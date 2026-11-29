-- Civic Connect — Production Relational Database Schema (PostgreSQL / MySQL Compatible)
-- Prototype persists state in data/civic_connect_db.json; execute this DDL when provisioning MySQL 8+ or PostgreSQL 15+.

CREATE TABLE departments (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  head_officer VARCHAR(120) NOT NULL,
  contact_email VARCHAR(160) NOT NULL,
  default_sla_hours INT NOT NULL DEFAULT 48,
  active_staff_count INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(24) NOT NULL CHECK (role IN ('citizen', 'official', 'admin')),
  ward VARCHAR(80),
  phone VARCHAR(32),
  department_code VARCHAR(32),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_department FOREIGN KEY (department_code) REFERENCES departments(code)
);

CREATE TABLE sla_config (
  priority VARCHAR(24) PRIMARY KEY CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  resolution_hours INT NOT NULL,
  escalation_grace_hours INT NOT NULL DEFAULT 12,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE complaints (
  id VARCHAR(36) PRIMARY KEY,
  complaint_code VARCHAR(32) NOT NULL UNIQUE,
  citizen_id VARCHAR(36) NOT NULL,
  category VARCHAR(64) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  image_url VARCHAR(512) NOT NULL,
  image_storage_mode VARCHAR(24) NOT NULL DEFAULT 'cloudinary',
  cloudinary_public_id VARCHAR(255),
  address VARCHAR(255) NOT NULL,
  ward VARCHAR(80) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  department_code VARCHAR(32) NOT NULL,
  assigned_officer_name VARCHAR(120) NOT NULL,
  priority VARCHAR(24) NOT NULL,
  status VARCHAR(24) NOT NULL CHECK (status IN ('submitted', 'assigned', 'in_progress', 'resolved', 'escalated')),
  escalation_level INT NOT NULL DEFAULT 0,
  escalated_to VARCHAR(120),
  official_remarks TEXT,
  sla_hours INT NOT NULL,
  ai_summary TEXT,
  ai_suggested_action TEXT,
  ai_priority_reason TEXT,
  ai_confidence INT,
  ai_reviewed_by_official BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deadline_at TIMESTAMP NOT NULL,
  resolved_at TIMESTAMP NULL,
  CONSTRAINT fk_complaint_citizen FOREIGN KEY (citizen_id) REFERENCES users(id),
  CONSTRAINT fk_complaint_department FOREIGN KEY (department_code) REFERENCES departments(code)
);

CREATE TABLE complaint_history (
  id VARCHAR(36) PRIMARY KEY,
  complaint_id VARCHAR(36) NOT NULL,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(24) NOT NULL,
  action VARCHAR(120) NOT NULL,
  note TEXT NOT NULL,
  status_after VARCHAR(24) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);

CREATE TABLE escalations (
  id VARCHAR(36) PRIMARY KEY,
  complaint_id VARCHAR(36) NOT NULL,
  from_level INT NOT NULL,
  to_level INT NOT NULL,
  escalated_to_role VARCHAR(80) NOT NULL,
  escalated_to_name VARCHAR(120) NOT NULL,
  reason TEXT NOT NULL,
  triggered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_escalation_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);

CREATE TABLE notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  complaint_code VARCHAR(32),
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(24) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_deadline ON complaints(deadline_at);
CREATE INDEX idx_complaints_department ON complaints(department_code);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
