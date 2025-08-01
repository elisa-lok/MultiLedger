package models

import (
	"encoding/json"
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

// UserSetting 用户设置模型
type UserSetting struct {
	ID          string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Key         string    `json:"key" gorm:"not null;unique;size:255" validate:"required,min=1,max=255"`
	Value       string    `json:"value" gorm:"not null" validate:"required"`
	Description string    `json:"description" gorm:"size:500"`
	DataType    string    `json:"data_type" gorm:"size:50;default:'string'"` // string, number, boolean, json
	IsSystem    bool      `json:"is_system" gorm:"default:false"`            // 系统设置不可删除
	UpdatedAt   time.Time `json:"updated_at"`
}

// TableName 指定表名
func (UserSetting) TableName() string {
	return "user_settings"
}

// BeforeCreate GORM钩子 - 创建前验证
func (u *UserSetting) BeforeCreate(tx *gorm.DB) error {
	return u.validate()
}

// BeforeUpdate GORM钩子 - 更新前验证
func (u *UserSetting) BeforeUpdate(tx *gorm.DB) error {
	return u.validate()
}

// validate 验证设置数据
func (u *UserSetting) validate() error {
	// 验证键名
	u.Key = strings.TrimSpace(u.Key)
	if u.Key == "" {
		return errors.New("设置键名不能为空")
	}
	if len(u.Key) > 255 {
		return errors.New("设置键名不能超过255个字符")
	}

	// 验证值
	if u.Value == "" {
		return errors.New("设置值不能为空")
	}

	// 根据数据类型验证值格式
	if err := u.validateValueByType(); err != nil {
		return err
	}

	return nil
}

// validateValueByType 根据数据类型验证值
func (u *UserSetting) validateValueByType() error {
	switch u.DataType {
	case "boolean":
		if u.Value != "true" && u.Value != "false" {
			return errors.New("布尔类型的值必须是 'true' 或 'false'")
		}
	case "number":
		// 简单的数字验证
		if strings.TrimSpace(u.Value) == "" {
			return errors.New("数字类型的值不能为空")
		}
	case "json":
		// 验证JSON格式
		var temp interface{}
		if err := json.Unmarshal([]byte(u.Value), &temp); err != nil {
			return errors.New("JSON格式无效: " + err.Error())
		}
	case "string":
		// 字符串类型无需特殊验证
	default:
		// 默认为字符串类型
		u.DataType = "string"
	}
	return nil
}

// GetBoolValue 获取布尔值
func (u *UserSetting) GetBoolValue() (bool, error) {
	if u.DataType != "boolean" {
		return false, errors.New("设置类型不是布尔值")
	}
	return u.Value == "true", nil
}

// GetJSONValue 获取JSON值
func (u *UserSetting) GetJSONValue(v interface{}) error {
	if u.DataType != "json" {
		return errors.New("设置类型不是JSON")
	}
	return json.Unmarshal([]byte(u.Value), v)
}

// SetBoolValue 设置布尔值
func (u *UserSetting) SetBoolValue(value bool) {
	u.DataType = "boolean"
	if value {
		u.Value = "true"
	} else {
		u.Value = "false"
	}
}

// SetJSONValue 设置JSON值
func (u *UserSetting) SetJSONValue(value interface{}) error {
	u.DataType = "json"
	data, err := json.Marshal(value)
	if err != nil {
		return err
	}
	u.Value = string(data)
	return nil
}

// CanDelete 检查是否可以删除
func (u *UserSetting) CanDelete() error {
	if u.IsSystem {
		return errors.New("系统设置不能删除")
	}
	return nil
}
