package model

import (
	"antd-extract/shared"
	"os"
)

type ComponentData struct {
	Name          string
	Dirname       string
	Documentation string
	Description   string
	ValidVersion  string
	WhenToUse     string
	Examples      []shared.ExampleInfoList
}

type DirInfo struct {
	os.DirEntry
	AbsPath string
}

type MetaDataResult struct {
	/** 提取时间 */
	ExtractedAt string
	/** 提取的组件数量 */
	ExtractedCount int
	/** 组件总数 */
	ComponentCount int
	/** 数据的 antd 版本 */
	AntdVersion string
}
