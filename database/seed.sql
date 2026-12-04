-- =============================================================================
-- Planora Reference Seed Data (Roles and Pricing Plans)
-- Note: Application startup DataSeeder also ensures idempotent seeding.
-- =============================================================================

USE planora;

INSERT IGNORE INTO roles (name) VALUES ('ROLE_USER'), ('ROLE_ADMIN');

INSERT INTO plans (
  code, name, description,
  monthly_price_inr, yearly_monthly_equivalent_inr, yearly_total_inr,
  max_projects, max_members, storage_gb, support_tier,
  badge_text, featured, active, display_order, features_json
) VALUES
(
  'STARTER',
  'Starter',
  'For individuals and early projects getting organized with calm, structured workflows.',
  0, 0, 0,
  '3 projects', '1 member', 1, 'Community support',
  'Free forever', FALSE, TRUE, 1,
  '["3 projects","Basic task management","1 GB storage","Community support"]'
),
(
  'PROFESSIONAL',
  'Professional',
  'For growing product teams managing active roadmaps, milestones, and cross-functional releases.',
  799, 599, 7188,
  'Unlimited', '10 team members', 50, 'Priority support',
  'Most Popular', TRUE, TRUE, 2,
  '["Unlimited projects","Advanced task management","50 GB storage","Priority support","Advanced analytics","10 team members"]'
),
(
  'BUSINESS',
  'Business',
  'For multi-team organizations needing custom workflows, executive reporting, and dedicated onboarding.',
  1499, 1124, 13488,
  'Unlimited', 'Unlimited members', 500, 'Dedicated support',
  'Best Value', FALSE, TRUE, 3,
  '["Unlimited team members","500 GB storage","Custom workflows","Dedicated support","Performance reports","Advanced permissions"]'
)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  monthly_price_inr = VALUES(monthly_price_inr),
  yearly_monthly_equivalent_inr = VALUES(yearly_monthly_equivalent_inr),
  yearly_total_inr = VALUES(yearly_total_inr);
