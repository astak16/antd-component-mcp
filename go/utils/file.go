package utils

import (
	"encoding/json"
	"fmt"
	"os"
)

func PathExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func Write(data interface{}, path string) bool {
	var bytes []byte
	var err error

	// 根据类型选择不同的编码方式
	switch v := data.(type) {
	case string:
		// 字符串直接写入
		bytes = []byte(v)
	case []byte:
		// 字节数组直接写入
		bytes = v
	default:
		// 其他类型使用 JSON 编码
		bytes, err = json.Marshal(data)
		if err != nil {
			fmt.Println("编码失败:", err)
			return false
		}
	}

	err = os.WriteFile(path, bytes, 0644)
	if err != nil {
		fmt.Println("写入文件失败:", err)
		return false
	}
	return true
}
