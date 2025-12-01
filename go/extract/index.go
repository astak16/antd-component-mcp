package extract

import (
	"antd-extract/constant"
	"antd-extract/model"
	"antd-extract/shared"
	"antd-extract/utils"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

func ExtractAllData(path string) error {
	os.Mkdir(constant.EXTRACTED_DATA_DIR, 0755)

	componentsPath := filepath.Join(path, "components")
	antdPackageJsonPath := filepath.Join(path, "package.json")
	// antdChangeLogPath := filepath.Join(path, ".dumi", "preset", "components-changelog-cn.json")

	isExist := utils.PathExists(componentsPath)
	if !isExist {
		return fmt.Errorf("❌ 错误：未找到 %s 目录，请传入正确的 Ant Design 目录", componentsPath)
	}

	dirs, err := utils.GetDirs(componentsPath)
	if err != nil {
		return fmt.Errorf("❌ 错误：读取 %s 目录，出错，出错的原因是：%v", componentsPath, err)
	}

	excludes := map[string]bool{"locale": true, "style": true, "version": true}
	var entries []model.DirInfo
	for _, dir := range dirs {
		if !excludes[dir.Name()] && !strings.HasPrefix(dir.Name(), ".") && !strings.HasPrefix(dir.Name(), "_") {
			fullPath := filepath.Join(componentsPath, dir.Name())
			entries = append(entries, model.DirInfo{DirEntry: dir, AbsPath: fullPath})
		}
	}
	fmt.Printf("🙈 共找到 %d 个潜在组件 \n", len(entries))
	componentDataMap := map[string]model.ComponentData{}
	processedCount := 0
	for _, entry := range entries {
		componentData := processComponent(entry.AbsPath, entry.Name())
		if componentData != nil {
			componentDataMap[entry.Name()] = *componentData
			processedCount += 1
		}
	}
	fmt.Printf("✅ 成功处理了 %d 个组件，共 %d 个\n", processedCount, len(entries))

	content, _ := os.ReadFile(antdPackageJsonPath)
	jsonStr := string(content)
	var data struct {
		Version string `json:"version"`
	}
	// 解析 JSON
	_ = json.Unmarshal([]byte(jsonStr), &data)
	metaDataResult := model.MetaDataResult{
		ExtractedAt:    time.Now().Format("2006-01-02 15:04:05"),
		ExtractedCount: processedCount,
		ComponentCount: len(entries),
		AntdVersion:    data.Version,
	}

	componentDatas := []model.ComponentData{}
	for _, componentData := range componentDataMap {
		componentDatas = append(componentDatas, model.ComponentData{
			Name:         componentData.Name,
			Dirname:      componentData.Dirname,
			Description:  componentData.Description,
			WhenToUse:    componentData.WhenToUse,
			ValidVersion: componentData.ValidVersion,
		})
	}

	utils.Write(componentDatas, constant.EXTRACTED_COMPONENTS_LIST_PATH)
	utils.Write(metaDataResult, constant.EXTRACTED_METADATA_PATH)
	os.Mkdir(constant.EXTRACTED_COMPONENTS_DATA_PATH, 0755)
	for _, componentData := range componentDataMap {
		componentDir := filepath.Join(constant.EXTRACTED_COMPONENTS_DATA_PATH, componentData.Name)
		os.Mkdir(componentDir, 0755)
		utils.Write(componentData.Documentation, filepath.Join(componentDir, constant.DOC_FILE_NAME))
		var builder strings.Builder
		builder.WriteString(fmt.Sprintf("## %s 组件示例\n", componentData.Name))
		for _, example := range componentData.Examples {
			builder.WriteString("### ")
			builder.WriteString(example.Name)
			builder.WriteString("\n\n")
			builder.WriteString(example.Description)
			builder.WriteString("\n\n```tsx\n")
			builder.WriteString(example.Code)
			builder.WriteString("```\n\n")
		}
		utils.Write(builder.String(), filepath.Join(componentDir, "examples.md"))
	}
	return nil
}

func processComponent(path string, dirname string) *model.ComponentData {
	indexPath := filepath.Join(path, "index.zh-CN.md")
	demoPath := filepath.Join(path, "demo")
	isExist := utils.PathExists(indexPath)
	if !isExist {
		fmt.Printf("⚠️ 跳过 %s - 官网不再展示当前组件\n", dirname)
		return nil
	}
	componentName := shared.ToPascalCase(dirname)
	componentData := &model.ComponentData{
		Name:          componentName,
		Dirname:       dirname,
		Documentation: "",
	}

	content, _ := os.ReadFile(indexPath)
	text := string(content)
	mdMatter := shared.ParseMDMatter(text)
	if mdMatter != nil {
		componentData.Description = mdMatter.Description
		if mdMatter.Tag != "" {
			componentData.ValidVersion = fmt.Sprintf("自 %s 起支持", mdMatter.Tag)
		}
	}

	processor := shared.Pipeline(
		shared.RemoveFrontMatter,
		func(doc string) string { return shared.RemoveSection(doc, "## Design Token") },
		func(doc string) string { return shared.RemoveSection(doc, "## 主题变量") },
		func(doc string) string { return shared.RemoveSection(doc, "## Semantic DOM") },
		func(doc string) string { return shared.InjectEmbedDoc(doc, path) },
	)
	result := processor(text)
	componentData.WhenToUse = shared.ExtractSection(result, shared.ExtractOptions{StartMatch: "## 何时使用"})
	componentData.Examples = shared.ExtractExamples(result)
	componentData.Documentation = regexp.MustCompile(constant.DOC_CLEANUP_EMPTY_LINE_PATTERN).ReplaceAllString(shared.RemoveSection(result, "\n## 代码演示"), "\n")

	if componentData.Documentation != "" && utils.PathExists(demoPath) {
		fmt.Printf("  🔍 找到 %d 个示例\n", len(componentData.Examples))
		exampleCount := 0
		for i := range componentData.Examples {
			example := &componentData.Examples[i]
			examplePathName := filepath.Join(demoPath, example.Name)
			content, err := os.ReadFile(fmt.Sprintf("%s.md", examplePathName))
			if err != nil {
				fmt.Printf("  ⚠️ 读取示例文件 %s 出错, 错误信息：%v\n", examplePathName, err)
				continue
			}
			text := string(content)
			text = shared.RemoveSection(text, "\n## en-US")
			text = regexp.MustCompile(constant.DOC_CLEANUP_EMPTY_LINE_PATTERN).ReplaceAllString(text, "\n")
			text = regexp.MustCompile("## zh-CN").ReplaceAllString(text, "")
			example.Description = text

			content, err = os.ReadFile(fmt.Sprintf("%s.tsx", examplePathName))
			code := string(content)
			code = regexp.MustCompile(constant.DOC_CLEANUP_EMPTY_LINE_PATTERN).ReplaceAllString(code, "\n")
			example.Code = code
			exampleCount += 1
		}
		fmt.Printf("  ✅ 已处理 %d 个示例\n", exampleCount)
	}
	return componentData
}
