package models

import (
	"errors"
	"reflect"
	"strings"

	"github.com/go-playground/validator/v10"
)

var validate *validator.Validate

func init() {
	validate = validator.New()

	// 注册自定义验证器
	validate.RegisterValidation("uppercase", validateUppercase)
	validate.RegisterValidation("hexcolor", validateHexColor)

	// 注册自定义标签名称
	validate.RegisterTagNameFunc(func(fld reflect.StructField) string {
		name := strings.SplitN(fld.Tag.Get("json"), ",", 2)[0]
		if name == "-" {
			return ""
		}
		return name
	})
}

// ValidateStruct 验证结构体
func ValidateStruct(s interface{}) error {
	if err := validate.Struct(s); err != nil {
		var validationErrors []string

		for _, err := range err.(validator.ValidationErrors) {
			validationErrors = append(validationErrors, getErrorMessage(err))
		}

		return errors.New(strings.Join(validationErrors, "; "))
	}
	return nil
}

// getErrorMessage 获取友好的错误消息
func getErrorMessage(fe validator.FieldError) string {
	field := fe.Field()
	tag := fe.Tag()

	switch tag {
	case "required":
		return field + "是必填字段"
	case "min":
		return field + "长度不能少于" + fe.Param() + "个字符"
	case "max":
		return field + "长度不能超过" + fe.Param() + "个字符"
	case "len":
		return field + "长度必须是" + fe.Param() + "个字符"
	case "gt":
		return field + "必须大于" + fe.Param()
	case "gte":
		return field + "必须大于等于" + fe.Param()
	case "lt":
		return field + "必须小于" + fe.Param()
	case "lte":
		return field + "必须小于等于" + fe.Param()
	case "oneof":
		return field + "必须是以下值之一: " + fe.Param()
	case "uppercase":
		return field + "必须是大写字母"
	case "hexcolor":
		return field + "必须是有效的十六进制颜色格式"
	default:
		return field + "格式不正确"
	}
}

// validateUppercase 验证是否为大写
func validateUppercase(fl validator.FieldLevel) bool {
	value := fl.Field().String()
	return value == strings.ToUpper(value)
}

// validateHexColor 验证十六进制颜色
func validateHexColor(fl validator.FieldLevel) bool {
	value := fl.Field().String()
	if value == "" {
		return true // 允许空值
	}
	return isValidHexColor(value)
}
