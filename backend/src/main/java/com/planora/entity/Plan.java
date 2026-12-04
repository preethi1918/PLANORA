package com.planora.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "plans")
public class Plan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "monthly_price_inr", nullable = false)
    private Integer monthlyPriceInr;

    @Column(name = "yearly_monthly_equivalent_inr", nullable = false)
    private Integer yearlyMonthlyEquivalentInr;

    @Column(name = "yearly_total_inr", nullable = false)
    private Integer yearlyTotalInr;

    @Column(name = "max_projects", nullable = false, length = 60)
    private String maxProjects;

    @Column(name = "max_members", nullable = false, length = 60)
    private String maxMembers;

    @Column(name = "storage_gb", nullable = false)
    private Integer storageGb;

    @Column(name = "support_tier", nullable = false, length = 80)
    private String supportTier;

    @Column(name = "badge_text", length = 60)
    private String badgeText;

    @Column(nullable = false)
    private boolean featured = false;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "features_json", nullable = false, columnDefinition = "TEXT")
    private String featuresJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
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

    public String getFeaturesJson() {
        return featuresJson;
    }

    public void setFeaturesJson(String featuresJson) {
        this.featuresJson = featuresJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
