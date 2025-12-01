package shared

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

type DocHandler func(string) string

// Pipeline 管道处理
func Pipeline(handlers ...DocHandler) DocHandler {
	return func(content string) string {
		result := content
		for _, handler := range handlers {
			result = handler(result)
		}
		return result
	}
}

func RemoveFrontMatter(content string) string {
	re := regexp.MustCompile(`(?s)^---\s*[\s\S]*?---\s*`)
	return re.ReplaceAllString(content, "")
}

type ExtractOptions struct {
	StartMatch string
	EndMatch   *regexp.Regexp
}

func ExtractSection(content string, opts ExtractOptions) string {
	// 验证 startMatch
	if opts.StartMatch == "" {
		return ""
	}

	// 默认 endMatch
	if opts.EndMatch == nil {
		opts.EndMatch = regexp.MustCompile(`\n## [^#]`)
	}

	startIndex := strings.Index(content, opts.StartMatch)
	if startIndex == -1 {
		return ""
	}

	startPos := startIndex + 1
	endPos := len(content)

	remaining := content[startPos:]
	matches := opts.EndMatch.FindStringIndex(remaining)

	if matches != nil && matches[0] >= 0 {
		endPos = startPos + matches[0]
	}

	return strings.TrimSpace(content[startIndex:endPos])
}

func RemoveSection(content string, startMatch string) string {
	section := ExtractSection(content, ExtractOptions{StartMatch: startMatch})
	if section != "" {
		return strings.Replace(content, section, "", 1)
	}
	return content
}

func InjectEmbedDoc(content string, path string) string {
	if !strings.Contains(content, "<embed") {
		return content
	}

	re := regexp.MustCompile(`<embed src="(.*)"><\/embed>`)
	result := re.ReplaceAllStringFunc(content, func(match string) string {

		submatches := re.FindStringSubmatch(match)
		if len(submatches) < 2 {
			return match
		}

		embedSrc := submatches[1]
		embedPath := filepath.Join(path, embedSrc)

		fileContent, err := os.ReadFile(embedPath)
		if err != nil {
			fmt.Printf("❌ 读取 embed 文件失败: %s, %v\n", embedSrc, err)
			return match
		}

		return string(fileContent)
	})

	return result
}

type ExampleInfoList struct {
	Name        string
	Title       string
	Description string
	Code        string
}

func ExtractExamples(content string) []ExampleInfoList {
	re := regexp.MustCompile(`<code src="\.\/demo\/([^"]+)\.tsx"(?:\s+[^>]*)?>(.+?)<\/code>`)

	matches := re.FindAllStringSubmatch(content, -1)
	if len(matches) == 0 {
		return []ExampleInfoList{}
	}
	var examples []ExampleInfoList

	for _, match := range matches {
		name := match[1]
		title := strings.TrimSpace(match[2])
		if strings.HasPrefix(name, "debug") || strings.HasPrefix(name, "_") {
			continue
		}
		if title == "" {
			title = name
		}

		examples = append(examples, ExampleInfoList{
			Name:        name,
			Title:       title,
			Description: "",
			Code:        "",
		})
	}

	return examples
}
