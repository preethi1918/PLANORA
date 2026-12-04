package com.planora.dto.plan;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planora.entity.Plan;
import java.util.Collections;
import java.util.List;

public class PlanResponse {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private Long id;
    private String code;
    private String name;
    private String description;
    private Integer monthlyPriceInr;
    private Integer yearlyMonthlyEquivalentInr;
    private Integer yearlyTotalInr;
    private Integer annualSavingsInr;
    private String maxProjects;
    private String maxMembers;
    private Integer storageGb;
    private String supportTier;
    private String badgeText;
    private boolean featured;
    private boolean active;
    private Integer displayOrder;
    private List<String> features;

    public static PlanResponse from(Plan plan) {
        PlanResponse dto = new PlanResponse();
        dto.setId(plan.getId());
        dto.setCode(plan.getCode());
        dto.setName(plan.getName());
        dto.setDescription(plan.getDescription());
        dto.setMonthlyPriceInr(plan.getMonthlyPriceInr());
        dto.setYearlyMonthlyEquivalentInr(plan.getYearlyMonthlyEquivalentInr());
        dto.setYearlyTotalInr(plan.getYearlyTotalInr());
        dto.setAnnualSavingsInr(Math.max(0, (plan.getMonthlyPriceInr() * 12) - plan.getYearlyTotalInr()));
        dto.setMaxProjects(plan.getMaxProjects());
        dto.setMaxMembers(plan.getMaxMembers());
        dto.setStorageGb(plan.getStorageGb());
        dto.setSupportTier(plan.getSupportTier());
        dto.setBadgeText(plan.getBadgeText());
        dto.setFeatured(plan.isFeatured());
        dto.setActive(plan.isActive());
        dto.setDisplayOrder(plan.getDisplayOrder());
        dto.setFeatures(parseFeatures(plan.getFeaturesJson()));
        return dto;
    }

    private static List<String> parseFeatures(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return MAPPER.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException ex) {
            return Collections.emptyList();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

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

    public Integer getAnnualSavingsInr() {
        return annualSavingsInr;
    }

    public void setAnnualSavingsInr(Integer annualSavingsInr) {
        this.annualSavingsInr = annualSavingsInr;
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
