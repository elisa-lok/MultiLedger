package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type StatisticsHandler struct {
	db *gorm.DB
}

func NewStatisticsHandler(db *gorm.DB) *StatisticsHandler {
	return &StatisticsHandler{db: db}
}

func (h *StatisticsHandler) GetOverview(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Get overview - to be implemented"})
}

func (h *StatisticsHandler) GetTrends(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Get trends - to be implemented"})
}

func (h *StatisticsHandler) GetCategoryStats(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Get category stats - to be implemented"})
}

func (h *StatisticsHandler) GetCurrencyStats(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Get currency stats - to be implemented"})
}
