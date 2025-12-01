package main

import (
	"antd-extract/extract"
	"fmt"
	"os"
	"path/filepath"
)

func main() {
	args := os.Args
	if len(args) > 1 {
		command := args[1]
		if command == "extract" {
			antdRelativePath := args[2]
			absPath, err := filepath.Abs(antdRelativePath)
			if err != nil {
				fmt.Println("错误:", err)
				os.Exit(1)
				return
			}
			err = extract.ExtractAllData(absPath)
			if err != nil {
				fmt.Println("❌ 致命错误:", err)
				os.Exit(1)
				return
			}
			os.Exit(0)
		} else if command == "version" {
			fmt.Println(Version)
		}
	} else {
		fmt.Println("No command provided")
	}
}
