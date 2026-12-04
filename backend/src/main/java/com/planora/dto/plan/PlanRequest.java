package com.planora.dto.plan;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public class PlanRequest {

    @NotBlank(message = "Plan code is required")
    @Size(max = 40)
    private String code;

    @NotBlank(message = "Plan name is required")
    @Size(max = 80)
    private String name;

    @NotBlank(message = "Plan description is required")
    @Size(max = 500)
    private String description;

    @NotNull
    @Min(0)
    private Integer monthlyPriceInr;

    @NotNull
    @Min(0)
    private Integer yearlyMonthlyEquivalentInr;

    @NotNull
    @Min(0)
    private Integer yearlyTotalInr;

    @NotBlank
    private String maxProjects;

    @NotBlank
    private String maxMembers;

    @NotNull
    @Min(1)
    private Integer storageGb;

    @NotBlank
    private String supportTier;

    private String badgeText;

    private boolean featured;

    private boolean active = true;

    private Integer displayOrder = 0;

    @NotEmpty(message = "At least one plan feature is required")
    private List<String> features;

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getMonthlyPriceInr() {
        return monthlyPriceInr;
    }

    public void setMonthlyPriceInr(Integer monthlyPriceInr) {
        this.monthlyPriceInr = monthlyPriceInr;
    }

    public Integer getYearlyMonthlyEquivalentInr() {
        return yearlyMonthlyEquivalentInr;
    }

    public void setYearlyMonthlyEquivalentInr(Integer yearlyMonthlyEquivalentInr) {
        this.yearlyMonthlyEquivalentInr = yearlyMonthlyEquivalentInr;
    }

    public Integer getYearlyTotalInr() {
        return yearlyTotalInr;
    }

    public void setYearlyTotalInr(Integer yearlyTotalInr) {
        this.yearlyTotalInr = yearlyTotalInr;
    }

    public String getMaxProjects() {
        return maxProjects;
    }

    public void setMaxProjects(String maxProjects) {
        this.maxProjects = maxProjects;
    }

    public String getMaxMembers() {
        return maxMembers;
    }

    public void setMaxMembers(String maxMembers) {
        this.maxMembers = maxMembers;
    }

    public Integer getStorageGb() {
        return storageGb;
    }

    public void setStorageGb(Integer storageGb) {
        this.storageGb = storageGb;
    }

    public String getSupportTier() {
        return supportTier;
    }

    public void setSupportTier(String supportTier) {
        this.supportTier = supportTier;
    }

    public String getBadgeText() {
        return badgeText;
    }

    public void setBadgeText(String badgeText) {
        this.badgeText = badgeText;
    }

    public boolean isFeatured() {
        return featured;
    }

    public void setFeatured(boolean featured) {
        this.featured = featured;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }

    public List<String> getFeatures() {
        return features;
    }

    public void setFeatures(List<String> features) {
        this.features = features;
    }
}
