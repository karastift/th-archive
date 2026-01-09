-- ============================
-- Database Initialization
-- ============================

-- Drop existing tables in correct dependency order
DROP TABLE IF EXISTS video_reactions;
DROP TABLE IF EXISTS videos;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;

-- ============================
-- USERS
-- ============================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL,
    description VARCHAR(255) NOT NULL
);

CREATE INDEX idx_users_username ON users(username);

-- ============================
-- COURSES
-- ============================
CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    professor_id INTEGER NOT NULL,
    CONSTRAINT fk_course_professor
        FOREIGN KEY (professor_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- ============================
-- VIDEOS
-- ============================
CREATE TABLE videos (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    title VARCHAR(255),
    description TEXT,
    filename VARCHAR(255),
    thumbnail VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    views INTEGER DEFAULT 0,
    duration VARCHAR(255),

    CONSTRAINT fk_video_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_video_course
        FOREIGN KEY (course_id)
        REFERENCES courses(id)
        ON DELETE CASCADE
);

-- ============================
-- VIDEO REACTIONS
-- ============================
CREATE TABLE video_reactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    video_id INTEGER NOT NULL,
    reaction BOOLEAN NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT fk_reaction_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_reaction_video
        FOREIGN KEY (video_id)
        REFERENCES videos(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_user_video_reaction UNIQUE (user_id, video_id)
);

-- ============================
-- MOCK DATA
-- ============================

-- Professors
INSERT INTO users (id, username, role, description) VALUES
(1000, 'Peter Bernhardt', 'professor', 'Bringt komplexe Konzepte mit Begeisterung verständlich auf den Punkt.'),
(1001, 'Sebastian Rönnau', 'professor', 'Verbindet Theorie und Praxis in innovativen Lehrformaten.'),
(1002, 'Iciar Dominguez Lacasa', 'professor', 'Engagiert für interdisziplinäre Forschung und internationale Kooperationen.'),
(1003, 'Matthias Walther', 'professor', 'Forscht leidenschaftlich an den Schnittstellen von Technik und Gesellschaft.');

INSERT INTO users (id, username, role, description) VALUES
(2000, 'Tom Schröter', 'student', 'Interessiert an digitalen Technologien und praktischen Projekten.'),
(2001, 'Kian van der Meer', 'student', 'Bringt kreative Ideen in Teamarbeiten ein und liebt Herausforderungen.'),
(2002, 'Pascal Winkler', 'student', 'Fokussiert auf Forschung und neue wissenschaftliche Ansätze.'),
(2003, 'Arne Gutschik', 'student', 'Engagiert sich für nachhaltige Lösungen und Innovation.'),
(2004, 'Gourav Gourav', 'student', 'Neugierig, vielseitig interessiert und immer auf der Suche nach neuen Erkenntnissen.');

-- Courses
INSERT INTO courses (name, description, professor_id) VALUES
('Einführung in die Wirtschaftsinformatik',
 'Grundlagen der Wirtschaftsinformatik, Informationssysteme und digitale Geschäftsmodelle.',
 1003),

('Grundlagen der Betriebswirtschaftslehre',
 'Zentrale betriebswirtschaftliche Konzepte, Unternehmen, Märkte und Strategien.',
 1002),

('Grundlagen der Programmierung',
 'Einführung in die Programmierung, grundlegende Syntax, Kontrollstrukturen und erste Konsolenanwendungen.',
 1000),

('Datenbanken',
 'Relationale Datenbanken, SQL, Datenmodellierung und Informationsmanagement.',
 1000),

('Software Engineering',
 'Methoden, Prinzipien und Werkzeuge zur professionellen Softwareentwicklung.',
 1000),

('Projektplanung und Projektmanagement',
 'Planung, Steuerung und Durchführung von IT-Projekten inklusive Methoden und Tools.',
 1001),

('Business Intelligence',
 'Analyse großer Datenmengen, Entscheidungsunterstützung und Aufbau von Data-Warehouse-Systemen.',
 1003),

('Cloud Computing',
 'Grundlagen und Konzepte von Cloud-Plattformen, Entwicklung und Betrieb von Anwendungen in der Cloud, Skalierung, Sicherheit und Best Practices.',
 1001);
