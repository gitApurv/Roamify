-- V2: User profiles table for application-level user data

CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY,
    display_name VARCHAR(100),
    bio TEXT,
    home_country VARCHAR(100),
    home_city VARCHAR(100),
    preferred_unit VARCHAR(10) DEFAULT 'KM',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
