CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE videos (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id),
  title VARCHAR(255),
  description TEXT,
  filename VARCHAR(255),
  preview_filename VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  views INT DEFAULT 0
);

CREATE TABLE video_reactions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id),
  video_id INT REFERENCES videos(id),
  reaction BOOLEAN, -- TRUE=Like, FALSE=Dislike
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, video_id)
);

-- CREATE TABLE logs (
--   id SERIAL PRIMARY KEY,
--   user_id INT REFERENCES users(id),
--   video_id INT REFERENCES videos(id),
--   level VARCHAR(20), -- ERROR, WARN, INFO
--   message TEXT,
--   created_at TIMESTAMP DEFAULT NOW()
-- );
