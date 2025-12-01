package shared

import (
	"fmt"
	"regexp"

	"gopkg.in/yaml.v3"
)

type AntdMdMatter struct {
	Category    string         `yaml:"category"`
	Title       string         `yaml:"title"`
	Subtitle    string         `yaml:"subtitle"`
	Description string         `yaml:"description"`
	Cover       string         `yaml:"cover"`
	CoverDark   string         `yaml:"coverDark"`
	Demo        map[string]int `yaml:"demo"`
	Group       interface{}    `yaml:"group"`
	Tag         string         `yaml:"tag"`
}

func ParseMDMatter(content string) *AntdMdMatter {
	// 提取 front matter（--- 之间的内容）
	re := regexp.MustCompile(`(?s)^---\n(.*?)\n---`)
	matches := re.FindStringSubmatch(content)

	if len(matches) < 2 {
		fmt.Println("  ❌ 错误：未找到 front matter")
		return nil
	}

	frontMatterStr := matches[1]
	var matter AntdMdMatter
	err := yaml.Unmarshal([]byte(frontMatterStr), &matter)
	if err != nil {
		fmt.Println("  ❌ 错误：解析 front matter 失败")
		return nil
	}
	return &matter
}
