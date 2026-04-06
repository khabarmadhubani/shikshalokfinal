--
-- PostgreSQL database dump
--

\restrict iIIQDoTabkB1d5FrRbSvtmZh6CnZVRpCGKl0fdE6Z3sUjhSsUkxXZQlp014rG9e

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: automation_workflows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.automation_workflows (
    id integer NOT NULL,
    name text NOT NULL,
    trigger text NOT NULL,
    type text DEFAULT 'email'::text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    actions integer DEFAULT 1 NOT NULL,
    runs integer DEFAULT 0 NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    last_run_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: automation_workflows_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.automation_workflows_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: automation_workflows_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.automation_workflows_id_seq OWNED BY public.automation_workflows.id;


--
-- Name: certificates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.certificates (
    id integer NOT NULL,
    student_id integer NOT NULL,
    student_name text DEFAULT ''::text NOT NULL,
    student_email text DEFAULT ''::text NOT NULL,
    course_id integer NOT NULL,
    course_title text DEFAULT ''::text NOT NULL,
    issued_by text DEFAULT ''::text NOT NULL,
    template_style text DEFAULT 'classic'::text NOT NULL,
    logo_url text DEFAULT ''::text,
    status text DEFAULT 'issued'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: certificates_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.certificates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: certificates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.certificates_id_seq OWNED BY public.certificates.id;


--
-- Name: course_lessons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.course_lessons (
    id integer NOT NULL,
    course_id integer NOT NULL,
    title text NOT NULL,
    type text DEFAULT 'video'::text NOT NULL,
    video_url text,
    pdf_url text,
    duration text DEFAULT ''::text NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    content jsonb,
    thumbnail_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: course_lessons_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.course_lessons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: course_lessons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.course_lessons_id_seq OWNED BY public.course_lessons.id;


--
-- Name: courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.courses (
    id integer NOT NULL,
    title text NOT NULL,
    instructor text NOT NULL,
    category text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    rating real DEFAULT 0 NOT NULL,
    students_count integer DEFAULT 0 NOT NULL,
    lessons_count integer DEFAULT 0 NOT NULL,
    duration text DEFAULT '0h 0m'::text NOT NULL,
    price real DEFAULT 0 NOT NULL,
    is_free boolean DEFAULT false NOT NULL,
    is_premium boolean DEFAULT false NOT NULL,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    revenue real DEFAULT 0 NOT NULL,
    thumbnail_url text,
    intro_video_url text,
    reels_view_count integer DEFAULT 0 NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    discounted_price real
);


--
-- Name: courses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.courses_id_seq OWNED BY public.courses.id;


--
-- Name: custom_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_pages (
    id integer NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    content text,
    image_url text,
    is_published boolean DEFAULT true NOT NULL,
    show_in_nav boolean DEFAULT false NOT NULL,
    nav_label text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: custom_pages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.custom_pages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: custom_pages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.custom_pages_id_seq OWNED BY public.custom_pages.id;


--
-- Name: doubt_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doubt_messages (
    id integer NOT NULL,
    doubt_id integer NOT NULL,
    sender_name text NOT NULL,
    sender_type text DEFAULT 'student'::text NOT NULL,
    message text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: doubt_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.doubt_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: doubt_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.doubt_messages_id_seq OWNED BY public.doubt_messages.id;


--
-- Name: doubts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doubts (
    id integer NOT NULL,
    user_id text NOT NULL,
    user_name text NOT NULL,
    course_id text NOT NULL,
    course_title text DEFAULT ''::text NOT NULL,
    title text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: doubts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.doubts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: doubts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.doubts_id_seq OWNED BY public.doubts.id;


--
-- Name: educator_bank_details; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educator_bank_details (
    id integer NOT NULL,
    educator_id integer NOT NULL,
    account_holder_name text DEFAULT ''::text NOT NULL,
    bank_name text DEFAULT ''::text NOT NULL,
    account_number text DEFAULT ''::text NOT NULL,
    ifsc_code text DEFAULT ''::text NOT NULL,
    upi_id text DEFAULT ''::text NOT NULL,
    preferred_method text DEFAULT 'bank'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: educator_bank_details_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.educator_bank_details_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: educator_bank_details_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.educator_bank_details_id_seq OWNED BY public.educator_bank_details.id;


--
-- Name: educator_features; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educator_features (
    id integer NOT NULL,
    educator_id integer NOT NULL,
    features text DEFAULT '{}'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: educator_features_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.educator_features_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: educator_features_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.educator_features_id_seq OWNED BY public.educator_features.id;


--
-- Name: educator_payout_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educator_payout_requests (
    id integer NOT NULL,
    educator_id integer NOT NULL,
    educator_name text DEFAULT ''::text NOT NULL,
    amount real DEFAULT 0 NOT NULL,
    account_holder_name text DEFAULT ''::text NOT NULL,
    bank_name text DEFAULT ''::text NOT NULL,
    account_number text DEFAULT ''::text NOT NULL,
    ifsc_code text DEFAULT ''::text NOT NULL,
    upi_id text DEFAULT ''::text NOT NULL,
    preferred_method text DEFAULT 'bank'::text NOT NULL,
    pan_number text DEFAULT ''::text NOT NULL,
    mobile_number text DEFAULT ''::text NOT NULL,
    id_type text DEFAULT ''::text NOT NULL,
    id_document_url text DEFAULT ''::text NOT NULL,
    note text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    admin_note text DEFAULT ''::text NOT NULL,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone
);


--
-- Name: educator_payout_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.educator_payout_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: educator_payout_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.educator_payout_requests_id_seq OWNED BY public.educator_payout_requests.id;


--
-- Name: educator_payouts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educator_payouts (
    id integer NOT NULL,
    educator_id integer NOT NULL,
    educator_name text DEFAULT ''::text NOT NULL,
    amount real DEFAULT 0 NOT NULL,
    note text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'paid'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: educator_payouts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.educator_payouts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: educator_payouts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.educator_payouts_id_seq OWNED BY public.educator_payouts.id;


--
-- Name: educators; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educators (
    id integer NOT NULL,
    name text NOT NULL,
    last_name text DEFAULT ''::text NOT NULL,
    email text NOT NULL,
    mobile text DEFAULT ''::text NOT NULL,
    address text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    state text DEFAULT ''::text NOT NULL,
    pincode text DEFAULT ''::text NOT NULL,
    qualification text DEFAULT ''::text NOT NULL,
    subject text DEFAULT ''::text NOT NULL,
    bio text DEFAULT ''::text NOT NULL,
    experience text DEFAULT ''::text NOT NULL,
    role text DEFAULT 'educator'::text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    mobile_verified boolean DEFAULT false NOT NULL,
    xp integer DEFAULT 0 NOT NULL,
    level integer DEFAULT 1 NOT NULL,
    streak_days integer DEFAULT 0 NOT NULL,
    avatar text,
    password_hash text DEFAULT ''::text NOT NULL,
    commission_rate real,
    followers_count integer DEFAULT 0 NOT NULL,
    hidden boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: educators_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.educators_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: educators_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.educators_id_seq OWNED BY public.educators.id;


--
-- Name: enrollments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.enrollments (
    id integer NOT NULL,
    student_name text DEFAULT ''::text NOT NULL,
    student_email text DEFAULT ''::text NOT NULL,
    user_id integer,
    course_id integer NOT NULL,
    course_title text DEFAULT ''::text NOT NULL,
    paid_amount real DEFAULT 0 NOT NULL,
    payment_id text DEFAULT ''::text NOT NULL,
    payment_method text DEFAULT 'free'::text NOT NULL,
    status text DEFAULT 'completed'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.enrollments_id_seq OWNED BY public.enrollments.id;


--
-- Name: feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback (
    id integer NOT NULL,
    user_id text NOT NULL,
    user_name text NOT NULL,
    course_id text NOT NULL,
    course_title text DEFAULT ''::text NOT NULL,
    rating integer NOT NULL,
    comment text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.feedback_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: feedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.feedback_id_seq OWNED BY public.feedback.id;


--
-- Name: live_chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.live_chat_messages (
    id integer NOT NULL,
    session_id integer NOT NULL,
    user_id text DEFAULT ''::text NOT NULL,
    user_name text NOT NULL,
    message text NOT NULL,
    is_host boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: live_chat_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.live_chat_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: live_chat_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.live_chat_messages_id_seq OWNED BY public.live_chat_messages.id;


--
-- Name: live_session_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.live_session_payments (
    id integer NOT NULL,
    session_id integer NOT NULL,
    user_id integer NOT NULL,
    student_name text DEFAULT ''::text NOT NULL,
    student_email text DEFAULT ''::text NOT NULL,
    paid_amount integer DEFAULT 0 NOT NULL,
    payment_method text DEFAULT 'online'::text NOT NULL,
    payment_ref text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: live_session_payments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.live_session_payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: live_session_payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.live_session_payments_id_seq OWNED BY public.live_session_payments.id;


--
-- Name: live_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.live_sessions (
    id integer NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    thumbnail text DEFAULT ''::text NOT NULL,
    educator_id integer DEFAULT 0 NOT NULL,
    educator_name text DEFAULT ''::text NOT NULL,
    subject text DEFAULT ''::text NOT NULL,
    scheduled_at timestamp with time zone,
    status text DEFAULT 'scheduled'::text NOT NULL,
    stream_url text DEFAULT ''::text NOT NULL,
    chat_enabled boolean DEFAULT true NOT NULL,
    is_paid boolean DEFAULT false NOT NULL,
    price integer DEFAULT 0 NOT NULL,
    viewer_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    ended_at timestamp with time zone
);


--
-- Name: live_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.live_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: live_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.live_sessions_id_seq OWNED BY public.live_sessions.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    type text DEFAULT 'info'::text NOT NULL,
    target_role text DEFAULT 'student'::text NOT NULL,
    sent_by text DEFAULT 'admin'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    link text
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: otps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.otps (
    id integer NOT NULL,
    identifier text NOT NULL,
    type text NOT NULL,
    otp text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: otps_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.otps_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: otps_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.otps_id_seq OWNED BY public.otps.id;


--
-- Name: qbank_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qbank_attempts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    quiz_id integer,
    subject_id integer NOT NULL,
    mode text DEFAULT 'practice'::text NOT NULL,
    answers json DEFAULT '{}'::json NOT NULL,
    score real DEFAULT 0 NOT NULL,
    total_questions integer DEFAULT 0 NOT NULL,
    correct_count integer DEFAULT 0 NOT NULL,
    time_taken integer DEFAULT 0 NOT NULL,
    completed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: qbank_attempts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.qbank_attempts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: qbank_attempts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.qbank_attempts_id_seq OWNED BY public.qbank_attempts.id;


--
-- Name: qbank_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qbank_questions (
    id integer NOT NULL,
    subject_id integer NOT NULL,
    sub_category_id integer,
    question_text text NOT NULL,
    options json DEFAULT '[]'::json NOT NULL,
    correct_index integer DEFAULT 0 NOT NULL,
    explanation text,
    difficulty text DEFAULT 'medium'::text NOT NULL,
    tags json DEFAULT '[]'::json NOT NULL,
    image_url text,
    is_daily boolean DEFAULT false NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    correct_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: qbank_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.qbank_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: qbank_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.qbank_questions_id_seq OWNED BY public.qbank_questions.id;


--
-- Name: qbank_quizzes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qbank_quizzes (
    id integer NOT NULL,
    subject_id integer NOT NULL,
    title text NOT NULL,
    question_ids json DEFAULT '[]'::json NOT NULL,
    question_count integer DEFAULT 10 NOT NULL,
    timer integer DEFAULT 30 NOT NULL,
    difficulty text DEFAULT 'mixed'::text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: qbank_quizzes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.qbank_quizzes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: qbank_quizzes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.qbank_quizzes_id_seq OWNED BY public.qbank_quizzes.id;


--
-- Name: qbank_sub_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qbank_sub_categories (
    id integer NOT NULL,
    subject_id integer NOT NULL,
    name text NOT NULL,
    icon text DEFAULT '📁'::text NOT NULL,
    description text,
    color text DEFAULT '#6366f1'::text NOT NULL,
    total_questions integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: qbank_sub_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.qbank_sub_categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: qbank_sub_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.qbank_sub_categories_id_seq OWNED BY public.qbank_sub_categories.id;


--
-- Name: qbank_subjects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qbank_subjects (
    id integer NOT NULL,
    name text NOT NULL,
    icon text DEFAULT '📚'::text NOT NULL,
    description text,
    color text DEFAULT '#6366f1'::text NOT NULL,
    total_questions integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: qbank_subjects_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.qbank_subjects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: qbank_subjects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.qbank_subjects_id_seq OWNED BY public.qbank_subjects.id;


--
-- Name: recorded_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recorded_sessions (
    id integer NOT NULL,
    live_session_id integer NOT NULL,
    educator_id integer DEFAULT 0 NOT NULL,
    educator_name text DEFAULT ''::text NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    video_path text NOT NULL,
    duration integer DEFAULT 0 NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    mime_type text DEFAULT 'video/webm'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: recorded_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recorded_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recorded_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recorded_sessions_id_seq OWNED BY public.recorded_sessions.id;


--
-- Name: reels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reels (
    id integer NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text,
    video_url text NOT NULL,
    thumbnail_url text,
    educator_name text NOT NULL,
    educator_id integer,
    course_id integer,
    views_count integer DEFAULT 0 NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: reels_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reels_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reels_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reels_id_seq OWNED BY public.reels.id;


--
-- Name: scheduled_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scheduled_jobs (
    id integer NOT NULL,
    name text NOT NULL,
    schedule text NOT NULL,
    next_run_at text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: scheduled_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.scheduled_jobs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: scheduled_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.scheduled_jobs_id_seq OWNED BY public.scheduled_jobs.id;


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    id integer NOT NULL,
    platform_name text DEFAULT 'ShikshaLok'::text NOT NULL,
    primary_color text DEFAULT '#5C4EFF'::text NOT NULL,
    accent_color text DEFAULT '#FF6B2B'::text NOT NULL,
    logo_url text,
    maintenance_mode boolean DEFAULT false NOT NULL,
    allow_registration boolean DEFAULT true NOT NULL,
    email_verification_required boolean DEFAULT false NOT NULL,
    max_free_courses_per_user integer DEFAULT 3 NOT NULL,
    subscription_price real DEFAULT 499 NOT NULL,
    referral_bonus_xp integer DEFAULT 100 NOT NULL,
    daily_goal_minutes integer DEFAULT 30 NOT NULL,
    streak_freezes_allowed integer DEFAULT 2 NOT NULL,
    featured_banner_text text DEFAULT 'Learn smarter, achieve more'::text NOT NULL,
    support_email text DEFAULT 'support@shikshaalok.com'::text NOT NULL,
    banner_enabled boolean DEFAULT true NOT NULL,
    banner_badge text DEFAULT 'Limited Time'::text NOT NULL,
    banner_title text DEFAULT 'Get Pro Access'::text NOT NULL,
    banner_subtitle text DEFAULT 'at 50% Off'::text NOT NULL,
    banner_cta text DEFAULT 'Claim Offer'::text NOT NULL,
    banner_gradient_from text DEFAULT '#6C5CE7'::text NOT NULL,
    banner_gradient_mid text DEFAULT '#a855f7'::text NOT NULL,
    banner_gradient_to text DEFAULT '#ec4899'::text NOT NULL,
    tabs_config text DEFAULT '[{"key":"index","label":"Home","icon":"🏠","visible":true},{"key":"courses","label":"Courses","icon":"📚","visible":true},{"key":"learn","label":"Learn","icon":"▶️","visible":true},{"key":"tests","label":"Tests","icon":"📝","visible":true},{"key":"profile","label":"Profile","icon":"👤","visible":true}]'::text NOT NULL,
    app_primary_color text DEFAULT '#7B61FF'::text NOT NULL,
    app_bg_color text DEFAULT '#08080f'::text NOT NULL,
    app_card_color text DEFAULT '#11111e'::text NOT NULL,
    home_tagline text DEFAULT 'Your learning journey'::text NOT NULL,
    show_reels boolean DEFAULT true NOT NULL,
    show_leaderboard boolean DEFAULT true NOT NULL,
    show_ai_doubt boolean DEFAULT true NOT NULL,
    show_streak boolean DEFAULT true NOT NULL,
    show_category_filter boolean DEFAULT true NOT NULL,
    hero_sections text DEFAULT '[{"id":"1","enabled":true,"type":"gradient","badge":"LIMITED TIME","title":"Get Pro Access","subtitle":"at 50% Off","cta":"Claim Offer","gradientFrom":"#6C5CE7","gradientMid":"#a855f7","gradientTo":"#ec4899","imageUrl":""}]'::text NOT NULL,
    page_configs text DEFAULT '{"courses":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"All Courses","heroSubtitle":"Find the perfect course for you","heroBadge":"","heroCta":"Browse","heroGradientFrom":"#6C5CE7","heroGradientTo":"#a855f7","heroImageUrl":""},"learn":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"Short Lessons","heroSubtitle":"Bite-sized learning, big results","heroBadge":"","heroCta":"Watch Now","heroGradientFrom":"#0984e3","heroGradientTo":"#6C5CE7","heroImageUrl":""},"tests":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"Practice Tests","heroSubtitle":"Sharpen your skills with mock tests","heroBadge":"","heroCta":"Start Test","heroGradientFrom":"#00b894","heroGradientTo":"#0984e3","heroImageUrl":""},"profile":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"My Profile","heroSubtitle":"Track your learning journey","heroBadge":"","heroCta":"Edit Profile","heroGradientFrom":"#e17055","heroGradientTo":"#d63031","heroImageUrl":""}}'::text NOT NULL,
    payment_gateways text DEFAULT '[{"id":"razorpay","name":"Razorpay","enabled":false,"displayName":"Pay with Razorpay","keyId":"","keySecret":""},{"id":"phonepay","name":"PhonePe","enabled":false,"displayName":"Pay with PhonePe","keyId":"","keySecret":""},{"id":"paytm","name":"Paytm","enabled":false,"displayName":"Pay with Paytm","keyId":"","keySecret":""},{"id":"stripe","name":"Stripe","enabled":false,"displayName":"Pay with Stripe","keyId":"","keySecret":""}]'::text NOT NULL,
    require_email_otp boolean DEFAULT false NOT NULL,
    require_mobile_otp boolean DEFAULT false NOT NULL,
    educator_panel_features text DEFAULT '{"canCreateCourses":true,"canEditCourses":true,"canDeleteCourses":true,"canManageLessons":true,"canViewStudents":true,"canViewEarnings":true,"canEditProfile":true,"canChangePassword":true}'::text NOT NULL,
    smtp_enabled boolean DEFAULT false NOT NULL,
    smtp_host text DEFAULT ''::text NOT NULL,
    smtp_port integer DEFAULT 587 NOT NULL,
    smtp_secure boolean DEFAULT false NOT NULL,
    smtp_user text DEFAULT ''::text NOT NULL,
    smtp_pass text DEFAULT ''::text NOT NULL,
    smtp_from text DEFAULT ''::text NOT NULL,
    sms_enabled boolean DEFAULT false NOT NULL,
    sms_provider text DEFAULT 'msg91'::text NOT NULL,
    sms_api_key text DEFAULT ''::text NOT NULL,
    sms_sender_id text DEFAULT ''::text NOT NULL,
    sms_template_id text DEFAULT ''::text NOT NULL,
    sms_sid text DEFAULT ''::text NOT NULL,
    platform_commission_rate integer DEFAULT 20 NOT NULL,
    privacy_policy text,
    contact_phone text DEFAULT ''::text NOT NULL,
    contact_email text DEFAULT ''::text NOT NULL,
    contact_address text DEFAULT ''::text NOT NULL,
    splash_screen_url text DEFAULT ''::text NOT NULL,
    app_icon_url text DEFAULT ''::text NOT NULL,
    play_store_url text DEFAULT ''::text NOT NULL,
    app_store_url text DEFAULT ''::text NOT NULL,
    facebook_url text DEFAULT ''::text NOT NULL,
    instagram_url text DEFAULT ''::text NOT NULL,
    youtube_url text DEFAULT ''::text NOT NULL,
    twitter_url text DEFAULT ''::text NOT NULL,
    whatsapp_number text DEFAULT ''::text NOT NULL,
    telegram_url text DEFAULT ''::text NOT NULL,
    tab_font_weight text DEFAULT 'normal'::text NOT NULL,
    website_config text DEFAULT '{"hero":{"tagline":"Learn from India''s Best Educators","subtitle":"Join millions learning UPSC, JEE, NEET, SSC & more","ctaPrimary":"Start Learning Free","ctaSecondary":"Explore Courses"},"categories":[{"id":"1","name":"UPSC","icon":"🏛️","color":"#6C5CE7","enabled":true},{"id":"2","name":"IIT-JEE","icon":"⚗️","color":"#00B894","enabled":true},{"id":"3","name":"NEET","icon":"🩺","color":"#E17055","enabled":true},{"id":"4","name":"SSC","icon":"📋","color":"#0984E3","enabled":true},{"id":"5","name":"CA/CS","icon":"📊","color":"#FDCB6E","enabled":true},{"id":"6","name":"Banking","icon":"🏦","color":"#A29BFE","enabled":true}],"testimonials":[{"id":"1","name":"Rahul Sharma","text":"Amazing platform! Cleared UPSC in first attempt.","avatar":"","role":"IAS Officer 2023"},{"id":"2","name":"Priya Mehta","text":"Best JEE preparation platform I have used.","avatar":"","role":"IIT Delhi Student"},{"id":"3","name":"Amit Singh","text":"SSC preparation made easy and effective.","avatar":"","role":"SSC CGL Selected"}],"seo":{"metaDescription":"India''s best online learning platform. Prepare for UPSC, JEE, NEET, SSC & more with top educators.","keywords":"online learning, UPSC, JEE, NEET, SSC, education India"},"footer":{"copyright":"© 2024 ShikshaLok. All rights reserved.","tagline":"Empowering learners across India"},"featuredTitle":"Popular Courses","educatorsTitle":"Learn from the Best","announcement":""}'::text NOT NULL,
    live_stream_volume_gain real DEFAULT 1 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    login_hero_tagline text DEFAULT 'Learn, Grow, Succeed'::text NOT NULL,
    login_hero_heading text DEFAULT 'Welcome back'::text NOT NULL,
    login_hero_subheading text DEFAULT 'Sign in to continue learning'::text NOT NULL,
    login_hero_image_url text DEFAULT ''::text NOT NULL,
    login_hero_gradient_from text DEFAULT '#7B61FF'::text NOT NULL,
    login_hero_gradient_to text DEFAULT '#9B8DFF'::text NOT NULL,
    ai_model text DEFAULT 'gpt-4o'::text NOT NULL,
    ai_temperature real DEFAULT 0.7 NOT NULL,
    ai_max_tokens integer DEFAULT 1024 NOT NULL,
    ai_features text DEFAULT '{"doubt_solver":true,"quiz_gen":true,"study_plan":true,"content_review":false,"plagiarism":false,"analytics_ai":true}'::text NOT NULL
);


--
-- Name: settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.settings_id_seq OWNED BY public.settings.id;


--
-- Name: test_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.test_questions (
    id integer NOT NULL,
    test_id integer NOT NULL,
    text text NOT NULL,
    options json DEFAULT '[]'::json NOT NULL,
    correct_index integer DEFAULT 0 NOT NULL,
    explanation text,
    subject text,
    order_index integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: test_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.test_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: test_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.test_questions_id_seq OWNED BY public.test_questions.id;


--
-- Name: tests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tests (
    id integer NOT NULL,
    title text NOT NULL,
    subject text NOT NULL,
    question_count integer DEFAULT 0 NOT NULL,
    duration integer DEFAULT 60 NOT NULL,
    difficulty text DEFAULT 'medium'::text NOT NULL,
    negative_marking boolean DEFAULT false NOT NULL,
    max_score real DEFAULT 100 NOT NULL,
    attempted_by integer DEFAULT 0 NOT NULL,
    avg_score real DEFAULT 0 NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: tests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tests_id_seq OWNED BY public.tests.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name text NOT NULL,
    last_name text DEFAULT ''::text NOT NULL,
    email text NOT NULL,
    mobile text DEFAULT ''::text NOT NULL,
    address text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    state text DEFAULT ''::text NOT NULL,
    pincode text DEFAULT ''::text NOT NULL,
    qualification text DEFAULT ''::text NOT NULL,
    role text DEFAULT 'student'::text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    mobile_verified boolean DEFAULT false NOT NULL,
    xp integer DEFAULT 0 NOT NULL,
    level integer DEFAULT 1 NOT NULL,
    streak_days integer DEFAULT 0 NOT NULL,
    enrolled_courses integer DEFAULT 0 NOT NULL,
    avatar text,
    password_hash text DEFAULT ''::text NOT NULL,
    active_session_token text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: automation_workflows id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.automation_workflows ALTER COLUMN id SET DEFAULT nextval('public.automation_workflows_id_seq'::regclass);


--
-- Name: certificates id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.certificates ALTER COLUMN id SET DEFAULT nextval('public.certificates_id_seq'::regclass);


--
-- Name: course_lessons id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_lessons ALTER COLUMN id SET DEFAULT nextval('public.course_lessons_id_seq'::regclass);


--
-- Name: courses id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courses ALTER COLUMN id SET DEFAULT nextval('public.courses_id_seq'::regclass);


--
-- Name: custom_pages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_pages ALTER COLUMN id SET DEFAULT nextval('public.custom_pages_id_seq'::regclass);


--
-- Name: doubt_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doubt_messages ALTER COLUMN id SET DEFAULT nextval('public.doubt_messages_id_seq'::regclass);


--
-- Name: doubts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doubts ALTER COLUMN id SET DEFAULT nextval('public.doubts_id_seq'::regclass);


--
-- Name: educator_bank_details id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_bank_details ALTER COLUMN id SET DEFAULT nextval('public.educator_bank_details_id_seq'::regclass);


--
-- Name: educator_features id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_features ALTER COLUMN id SET DEFAULT nextval('public.educator_features_id_seq'::regclass);


--
-- Name: educator_payout_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payout_requests ALTER COLUMN id SET DEFAULT nextval('public.educator_payout_requests_id_seq'::regclass);


--
-- Name: educator_payouts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payouts ALTER COLUMN id SET DEFAULT nextval('public.educator_payouts_id_seq'::regclass);


--
-- Name: educators id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educators ALTER COLUMN id SET DEFAULT nextval('public.educators_id_seq'::regclass);


--
-- Name: enrollments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollments ALTER COLUMN id SET DEFAULT nextval('public.enrollments_id_seq'::regclass);


--
-- Name: feedback id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback ALTER COLUMN id SET DEFAULT nextval('public.feedback_id_seq'::regclass);


--
-- Name: live_chat_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_chat_messages ALTER COLUMN id SET DEFAULT nextval('public.live_chat_messages_id_seq'::regclass);


--
-- Name: live_session_payments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_session_payments ALTER COLUMN id SET DEFAULT nextval('public.live_session_payments_id_seq'::regclass);


--
-- Name: live_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_sessions ALTER COLUMN id SET DEFAULT nextval('public.live_sessions_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: otps id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.otps ALTER COLUMN id SET DEFAULT nextval('public.otps_id_seq'::regclass);


--
-- Name: qbank_attempts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_attempts ALTER COLUMN id SET DEFAULT nextval('public.qbank_attempts_id_seq'::regclass);


--
-- Name: qbank_questions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_questions ALTER COLUMN id SET DEFAULT nextval('public.qbank_questions_id_seq'::regclass);


--
-- Name: qbank_quizzes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_quizzes ALTER COLUMN id SET DEFAULT nextval('public.qbank_quizzes_id_seq'::regclass);


--
-- Name: qbank_sub_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_sub_categories ALTER COLUMN id SET DEFAULT nextval('public.qbank_sub_categories_id_seq'::regclass);


--
-- Name: qbank_subjects id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_subjects ALTER COLUMN id SET DEFAULT nextval('public.qbank_subjects_id_seq'::regclass);


--
-- Name: recorded_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recorded_sessions ALTER COLUMN id SET DEFAULT nextval('public.recorded_sessions_id_seq'::regclass);


--
-- Name: reels id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reels ALTER COLUMN id SET DEFAULT nextval('public.reels_id_seq'::regclass);


--
-- Name: scheduled_jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_jobs ALTER COLUMN id SET DEFAULT nextval('public.scheduled_jobs_id_seq'::regclass);


--
-- Name: settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings ALTER COLUMN id SET DEFAULT nextval('public.settings_id_seq'::regclass);


--
-- Name: test_questions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_questions ALTER COLUMN id SET DEFAULT nextval('public.test_questions_id_seq'::regclass);


--
-- Name: tests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tests ALTER COLUMN id SET DEFAULT nextval('public.tests_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: automation_workflows; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.automation_workflows (id, name, trigger, type, status, actions, runs, description, last_run_at, created_at) FROM stdin;
\.


--
-- Data for Name: certificates; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.certificates (id, student_id, student_name, student_email, course_id, course_title, issued_by, template_style, logo_url, status, created_at) FROM stdin;
1	6	Prof. Raj Kumar	raj@example.com	2	Physics Mechanics Mastery	ShikshaLok	classic	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/4b4e2ae8f325140e0ab93478.png	issued	2026-04-06 03:34:35.985439+00
\.


--
-- Data for Name: course_lessons; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.course_lessons (id, course_id, title, type, video_url, pdf_url, duration, order_index, content, thumbnail_url, created_at) FROM stdin;
1	1	Introduction to JEE Mathematics	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4	\N	12:30	0	\N	\N	2026-04-06 02:57:04.266875+00
2	1	Limits & Continuity Concepts	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4	\N	18:45	1	\N	\N	2026-04-06 02:57:04.272221+00
3	1	Derivatives - Core Techniques	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4	\N	22:10	2	\N	\N	2026-04-06 02:57:04.276575+00
4	1	Calculus Formula Sheet	pdf	\N	https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf	4 pages	3	\N	\N	2026-04-06 02:57:04.2811+00
5	1	Calculus Practice Quiz	quiz	\N	\N	30:00	4	\N	\N	2026-04-06 02:57:04.284932+00
6	1	Integration Techniques	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4	\N	25:00	5	\N	\N	2026-04-06 02:57:04.28963+00
7	2	Newton's Laws of Motion	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4	\N	15:20	0	\N	\N	2026-04-06 02:57:04.293836+00
8	2	Work, Energy & Power	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4	\N	19:30	1	\N	\N	2026-04-06 02:57:04.298182+00
9	2	Mechanics Formula Booklet	pdf	\N	https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf	8 pages	2	\N	\N	2026-04-06 02:57:04.302247+00
10	2	Chapter Test - Mechanics	quiz	\N	\N	45:00	3	\N	\N	2026-04-06 02:57:04.306741+00
11	3	IUPAC Nomenclature	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4	\N	16:00	0	\N	\N	2026-04-06 02:57:04.310547+00
12	3	Reaction Mechanisms	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4	\N	21:30	1	\N	\N	2026-04-06 02:57:04.314921+00
13	3	Named Reactions Guide	pdf	\N	https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf	10 pages	2	\N	\N	2026-04-06 02:57:04.318579+00
14	3	Organic Chemistry Quiz	quiz	\N	\N	30:00	3	\N	\N	2026-04-06 02:57:04.323008+00
15	4	Python Basics & Setup	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4	\N	14:00	0	\N	\N	2026-04-06 02:57:04.327272+00
16	4	Data Types & Variables	video	https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4	\N	18:00	1	\N	\N	2026-04-06 02:57:04.331309+00
17	4	Python Cheatsheet PDF	pdf	\N	https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf	5 pages	2	\N	\N	2026-04-06 02:57:04.335671+00
18	4	Python Practice Quiz	quiz	\N	\N	20:00	3	\N	\N	2026-04-06 02:57:04.339784+00
19	7	Presentation1	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/b9d20b0840cda7e5e76836a1.mp4	\N		0	\N	\N	2026-04-06 03:18:46.057548+00
20	7	videoplayback (2)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/28ef9b53a5b24431c5b3b444.mp4	\N		1	\N	\N	2026-04-06 03:19:06.686452+00
21	7	Pre Employment Collection Form 1	pdf	\N	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/7f8174e7f4a5259ef8ae533d.pdf		2	\N	\N	2026-04-06 03:19:15.657881+00
22	7	test	quiz	\N	\N	1	3	[{"id": "sly14ebcm3e", "text": "a", "options": ["a", "a", "a", "a"], "explanation": "", "correctIndex": 0}, {"id": "eim6jtth2l", "text": "a", "options": ["a", "a", "a", "a"], "explanation": "", "correctIndex": 1}]	\N	2026-04-06 03:19:42.958862+00
23	8	Vlog	video	https://drive.google.com/file/d/1G5ii4K-Aq-ZHTh3wx83POwhRfHEEWyrc/view?usp=sharing	\N		0	\N	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/7836d152eed57a5c7fd8d316.jpeg	2026-04-06 03:39:09.97508+00
24	8	Vlog test 2	video	https://drive.google.com/file/d/1QRc0CucuYBVse2LQunK_HaUvBN5DLmtz/view?usp=sharing	\N		1	\N	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/f22c3905026585bcc618fb40.jpeg	2026-04-06 03:41:55.091013+00
25	8	Volog 3	video	https://youtu.be/_ZN-WH8WqIE?si=fye59OnOjzWuwZA3	\N	test	2	\N	\N	2026-04-06 04:24:36.343455+00
26	8	videoplayback (2)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/c680c7a29f19528558d312a7.mp4	\N		3	\N	\N	2026-04-06 07:26:32.849989+00
28	10	videoplayback (2)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/845054aebb29d2b1c7e9414a.mp4	\N		0	\N	\N	2026-04-06 08:11:43.168025+00
29	11	videoplayback (2)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/2f1bcc9c81e4f0bebb1ca141.mp4	\N		0	\N	\N	2026-04-06 08:14:38.44724+00
30	11	videoplayback (1)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/ed5b8fee5dfac4358f4b9e59.mp4	\N		1	\N	\N	2026-04-06 08:14:48.047503+00
31	12	videoplayback (2)	video	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/03fc0128d77be054cb2476ee.mp4	\N		0	\N	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/076224c3b767b009b0198a32.png	2026-04-06 08:25:07.728275+00
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.courses (id, title, instructor, category, status, rating, students_count, lessons_count, duration, price, is_free, is_premium, tags, description, revenue, thumbnail_url, intro_video_url, reels_view_count, likes_count, created_at, updated_at, discounted_price) FROM stdin;
5	Biology Cell Theory & Genetics	Dr. Sunita Rao	Biology	draft	0	0	60	45h 0m	999	f	f	{Biology,NEET,Genetics}	Complete NEET Biology covering cell biology and genetics.	0	\N	\N	3	0	2026-04-06 02:57:04.246655+00	2026-04-06 05:48:34.697+00	\N
10	tets	test	Mathematics	published	0	0	0	0h 0m	0	t	f	{saf}	afsf	0	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/961948e6726e9ac95e91004b.png	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/7d4e4e50763bab511d50595c.mp4	0	0	2026-04-06 08:11:21.292516+00	2026-04-06 08:11:58.663+00	\N
1	Complete Mathematics for JEE 2025	Dr. Priya Sharma	Mathematics	published	4.9	45200	180	120h 30m	2999	f	t	{JEE,Mathematics,Calculus}	Comprehensive JEE Mathematics covering all chapters with detailed solutions and 500+ practice problems.	87500	\N	\N	2	0	2026-04-06 02:57:04.232506+00	2026-04-06 03:24:13.306+00	\N
6	English Grammar Masterclass	Ms. Prerna Shah	English	pending	4.5	5400	50	30h 0m	499	f	f	{English,Grammar}	Advanced English grammar and writing skills for competitive exams.	2700	\N	\N	2	0	2026-04-06 02:57:04.25033+00	2026-04-06 03:24:15.518+00	\N
2	Physics Mechanics Mastery	Prof. Raj Kumar	Physics	published	4.8	32100	140	90h 15m	1999	f	f	{Physics,Mechanics,NEET}	Master Newton laws, work-energy theorem, and rotational dynamics.	54000	\N	\N	2	0	2026-04-06 02:57:04.244708+00	2026-04-06 03:24:16.564+00	\N
7	Test Course	ravindra test singh	Mathematics	published	0	1	0	15	499	t	f	{}	Tset	0	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/2ff46259e323d7f91c25669e.png	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/b2e11c62ced91d22c904b62d.mp4	2	0	2026-04-06 03:18:21.510006+00	2026-04-06 08:23:22.023+00	\N
12	Test 3	ravindra test singh	Mathematics	published	0	0	0	0h 0m	0	t	f	{}	dsad	0	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/8ad50a63b848504d16449015.png	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/24a57a1c4e708701c9e2fa82.mp4	0	0	2026-04-06 08:24:43.04218+00	2026-04-06 08:24:43.04218+00	\N
3	Organic Chemistry Fundamentals	Dr. Ananya Singh	Chemistry	published	4.7	28500	120	80h 0m	1499	f	f	{Chemistry,Organic,NEET}	In-depth organic chemistry with reaction mechanisms and named reactions.	42000	\N	\N	3	0	2026-04-06 02:57:04.24525+00	2026-04-06 03:24:41.394+00	\N
4	Python for Data Science	Rahul Gupta	CS	published	4.6	18200	95	60h 0m	0	t	f	{Python,"Data Science",CS}	Free introductory Python programming course covering basics through data analysis.	0	\N	\N	3	0	2026-04-06 02:57:04.246135+00	2026-04-06 03:24:41.743+00	\N
11	paid test	ada	Mathematics	published	0	0	0	0h 0m	96	f	t	{}	sda	0	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/f3ee3398252f953f9c165e3d.png	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/0f9f54da7b9a87a583514c6d.mp4	0	0	2026-04-06 08:14:13.286305+00	2026-04-06 09:33:40.746+00	\N
8	Test Course 2	ravindra test singh	Mathematics	published	0	1	0	0h 0m	4999	f	t	{}		0	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/fb75222866df854a3e0467bf.jpeg	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/b8adc7888d89a2bb063240ec.mp4	0	0	2026-04-06 03:36:32.518654+00	2026-04-06 09:34:28.182+00	499
\.


--
-- Data for Name: custom_pages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.custom_pages (id, slug, title, content, image_url, is_published, show_in_nav, nav_label, created_at) FROM stdin;
\.


--
-- Data for Name: doubt_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.doubt_messages (id, doubt_id, sender_name, sender_type, message, created_at) FROM stdin;
\.


--
-- Data for Name: doubts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.doubts (id, user_id, user_name, course_id, course_title, title, status, created_at) FROM stdin;
\.


--
-- Data for Name: educator_bank_details; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.educator_bank_details (id, educator_id, account_holder_name, bank_name, account_number, ifsc_code, upi_id, preferred_method, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: educator_features; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.educator_features (id, educator_id, features, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: educator_payout_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.educator_payout_requests (id, educator_id, educator_name, amount, account_holder_name, bank_name, account_number, ifsc_code, upi_id, preferred_method, pan_number, mobile_number, id_type, id_document_url, note, status, admin_note, requested_at, resolved_at) FROM stdin;
\.


--
-- Data for Name: educator_payouts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.educator_payouts (id, educator_id, educator_name, amount, note, status, created_at) FROM stdin;
\.


--
-- Data for Name: educators; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.educators (id, name, last_name, email, mobile, address, city, state, pincode, qualification, subject, bio, experience, role, status, email_verified, mobile_verified, xp, level, streak_days, avatar, password_hash, commission_rate, followers_count, hidden, created_at, updated_at) FROM stdin;
2	ravindra test	singh	test1@gmail.com	9845856938					msc				educator	active	t	t	0	1	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	\N	0	f	2026-04-06 03:17:19.311765+00	2026-04-06 03:17:19.311765+00
\.


--
-- Data for Name: enrollments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.enrollments (id, student_name, student_email, user_id, course_id, course_title, paid_amount, payment_id, payment_method, status, created_at) FROM stdin;
1			8	8	Test Course 2	0		free	completed	2026-04-06 03:53:40.281282+00
2	ravindrae singh	test@gmail.com	8	7	Test Course	0		free	completed	2026-04-06 08:23:22.019465+00
\.


--
-- Data for Name: feedback; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.feedback (id, user_id, user_name, course_id, course_title, rating, comment, created_at) FROM stdin;
\.


--
-- Data for Name: live_chat_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.live_chat_messages (id, session_id, user_id, user_name, message, is_host, created_at) FROM stdin;
\.


--
-- Data for Name: live_session_payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.live_session_payments (id, session_id, user_id, student_name, student_email, paid_amount, payment_method, payment_ref, created_at) FROM stdin;
\.


--
-- Data for Name: live_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.live_sessions (id, title, description, thumbnail, educator_id, educator_name, subject, scheduled_at, status, stream_url, chat_enabled, is_paid, price, viewer_count, created_at, ended_at) FROM stdin;
1	test	sdsf	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/bf14afc23861a9208e8ac66f.jpg	0		Physics	2026-04-06 03:00:00+00	scheduled		t	t	299	0	2026-04-06 03:01:06.94997+00	\N
2	live test		https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/e0f807e7e748257e4b48015c.png	2	ravindra test singh	Geography	2026-04-06 04:20:00+00	live		t	f	0	0	2026-04-06 03:20:26.118486+00	\N
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, title, body, type, target_role, sent_by, created_at, link) FROM stdin;
2	hi	aall	announcement	student	admin	2026-04-06 06:28:53.026873+00	\N
3	New Course Available	"tets" is now available by test. Check it out!	announcement	student	system	2026-04-06 08:11:58.668893+00	/courses/10
4	New Course Available	"Test 3" is now available by ravindra test singh. Check it out!	announcement	student	system	2026-04-06 08:24:43.046266+00	/courses/12
5	New Course Available	"paid test" is now available by ada. Check it out!	announcement	student	system	2026-04-06 09:33:40.781883+00	/courses/11
6	New Course Available	"Test Course 2" is now available by ravindra test singh. Check it out!	announcement	student	system	2026-04-06 09:34:28.187721+00	/courses/8
\.


--
-- Data for Name: otps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.otps (id, identifier, type, otp, expires_at, used, created_at) FROM stdin;
1	9875696869	mobile	895934	2026-04-06 09:25:59.648+00	t	2026-04-06 09:15:59.650739+00
2	9871453194	mobile	498034	2026-04-06 09:29:14.002+00	t	2026-04-06 09:19:14.003558+00
3	8102255138	mobile	947634	2026-04-06 10:30:14.781+00	f	2026-04-06 10:20:14.786926+00
4	9905037094	mobile	509201	2026-04-06 10:35:00.769+00	f	2026-04-06 10:25:00.770915+00
\.


--
-- Data for Name: qbank_attempts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.qbank_attempts (id, user_id, quiz_id, subject_id, mode, answers, score, total_questions, correct_count, time_taken, completed_at) FROM stdin;
1	8	\N	10	practice	{"1":1}	0	1	0	0	2026-04-06 03:32:08.709931+00
\.


--
-- Data for Name: qbank_questions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.qbank_questions (id, subject_id, sub_category_id, question_text, options, correct_index, explanation, difficulty, tags, image_url, is_daily, attempt_count, correct_count, created_at, updated_at) FROM stdin;
1	10	1	a	["a","a","a","a"]	0	aa	medium	[]	\N	t	1	0	2026-04-06 03:31:58.095388+00	2026-04-06 03:32:08.715+00
2	10	1	asa	["as","sa","sa","sa"]	2	saas	medium	[]	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/7fadcf6049164430eca20515.jpeg	f	0	0	2026-04-06 03:37:04.897516+00	2026-04-06 03:37:04.897516+00
\.


--
-- Data for Name: qbank_quizzes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.qbank_quizzes (id, subject_id, title, question_ids, question_count, timer, difficulty, status, attempt_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: qbank_sub_categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.qbank_sub_categories (id, subject_id, name, icon, description, color, total_questions, status, created_at, updated_at) FROM stdin;
1	10	Monitor	📁		#6366f1	0	active	2026-04-06 03:30:29.961536+00	2026-04-06 03:30:29.961536+00
\.


--
-- Data for Name: qbank_subjects; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.qbank_subjects (id, name, icon, description, color, total_questions, status, created_at, updated_at) FROM stdin;
1	History	📚		#6366f1	0	active	2026-04-06 03:26:31.569914+00	2026-04-06 03:26:31.569914+00
2	Geography	📚		#6366f1	0	active	2026-04-06 03:26:44.779898+00	2026-04-06 03:26:44.779898+00
3	Polity	📚		#6366f1	0	active	2026-04-06 03:26:55.519758+00	2026-04-06 03:26:55.519758+00
4	Economy	📚		#6366f1	0	active	2026-04-06 03:27:07.088909+00	2026-04-06 03:27:07.088909+00
5	General Science	📚		#6366f1	0	active	2026-04-06 03:27:19.799154+00	2026-04-06 03:27:19.799154+00
6	General Awareness/GK	📚		#6366f1	0	active	2026-04-06 03:27:32.788537+00	2026-04-06 03:27:32.788537+00
7	Mathematics	📚		#6366f1	0	active	2026-04-06 03:28:25.175344+00	2026-04-06 03:28:25.175344+00
8	Science	📚		#6366f1	0	active	2026-04-06 03:28:34.659322+00	2026-04-06 03:28:34.659322+00
9	Social Science	📚		#6366f1	0	active	2026-04-06 03:28:47.549951+00	2026-04-06 03:28:47.549951+00
10	Computer 	📚		#6366f1	2	active	2026-04-06 03:29:10.124052+00	2026-04-06 03:37:04.903+00
\.


--
-- Data for Name: recorded_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recorded_sessions (id, live_session_id, educator_id, educator_name, title, video_path, duration, view_count, mime_type, created_at) FROM stdin;
\.


--
-- Data for Name: reels; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reels (id, title, description, video_url, thumbnail_url, educator_name, educator_id, course_id, views_count, likes_count, status, created_at) FROM stdin;
1	Test	test	https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/2fd7f8a7e91217af3416dcc3.mp4	\N	ravindra test	2	\N	1	0	active	2026-04-06 03:20:50.178158
\.


--
-- Data for Name: scheduled_jobs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.scheduled_jobs (id, name, schedule, next_run_at, status, created_at) FROM stdin;
\.


--
-- Data for Name: settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.settings (id, platform_name, primary_color, accent_color, logo_url, maintenance_mode, allow_registration, email_verification_required, max_free_courses_per_user, subscription_price, referral_bonus_xp, daily_goal_minutes, streak_freezes_allowed, featured_banner_text, support_email, banner_enabled, banner_badge, banner_title, banner_subtitle, banner_cta, banner_gradient_from, banner_gradient_mid, banner_gradient_to, tabs_config, app_primary_color, app_bg_color, app_card_color, home_tagline, show_reels, show_leaderboard, show_ai_doubt, show_streak, show_category_filter, hero_sections, page_configs, payment_gateways, require_email_otp, require_mobile_otp, educator_panel_features, smtp_enabled, smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass, smtp_from, sms_enabled, sms_provider, sms_api_key, sms_sender_id, sms_template_id, sms_sid, platform_commission_rate, privacy_policy, contact_phone, contact_email, contact_address, splash_screen_url, app_icon_url, play_store_url, app_store_url, facebook_url, instagram_url, youtube_url, twitter_url, whatsapp_number, telegram_url, tab_font_weight, website_config, live_stream_volume_gain, updated_at, login_hero_tagline, login_hero_heading, login_hero_subheading, login_hero_image_url, login_hero_gradient_from, login_hero_gradient_to, ai_model, ai_temperature, ai_max_tokens, ai_features) FROM stdin;
1	ShikshaLok	#5C4EFF	#FF6B2B	\N	f	t	f	3	499	100	30	2	Learn smarter, achieve more	support@shikshaalok.com	t	Limited Time	Get Pro Access	at 50% Off	Claim Offer	#6C5CE7	#a855f7	#ec4899	[{"key":"index","label":"Home","icon":"🏠","visible":true},{"key":"courses","label":"Courses","icon":"📚","visible":true},{"key":"learn","label":"Learn","icon":"▶️","visible":true},{"key":"tests","label":"Tests","icon":"📝","visible":true},{"key":"profile","label":"Profile","icon":"👤","visible":true},{"key":"qbank","label":"QBank","icon":"🧠","visible":true}]	#7B61FF	#003d17	#11111e	Your learning journey	t	t	t	t	t	[{"id":"1","enabled":true,"type":"gradient","badge":"LIMITED TIME","title":"Get Pro Access","subtitle":"at 50% Off","cta":"Claim Offer","gradientFrom":"#6C5CE7","gradientMid":"#a855f7","gradientTo":"#ec4899","imageUrl":""}]	{"courses":{"pageLabel":"","pageIcon":"","bgColor":"#00a388","textColor":"#ffffff","heroEnabled":false,"heroTitle":"All Courses","heroSubtitle":"Find the perfect course for you","heroBadge":"","heroCta":"Browse","heroGradientFrom":"#6C5CE7","heroGradientTo":"#a855f7","heroCourseId":"","heroImageUrl":""},"learn":{"pageLabel":"","pageIcon":"","bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"Short Lessons","heroSubtitle":"Bite-sized learning, big results","heroBadge":"","heroCta":"Watch Now","heroGradientFrom":"#0984e3","heroGradientTo":"#6C5CE7","heroCourseId":"","heroImageUrl":""},"tests":{"pageLabel":"","pageIcon":"","bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"Practice Tests","heroSubtitle":"Sharpen your skills with mock tests","heroBadge":"","heroCta":"Start Test","heroGradientFrom":"#00b894","heroGradientTo":"#0984e3","heroCourseId":"","heroImageUrl":""},"profile":{"pageLabel":"","pageIcon":"","bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"My Profile","heroSubtitle":"Track your learning journey","heroBadge":"","heroCta":"Edit Profile","heroGradientFrom":"#e17055","heroGradientTo":"#d63031","heroCourseId":"","heroImageUrl":""},"index":{"pageLabel":"Home","pageIcon":"📄","bgColor":"#009483","textColor":"","heroEnabled":false,"heroTitle":"","heroSubtitle":"","heroBadge":"","heroCta":"","heroGradientFrom":"#6C5CE7","heroGradientTo":"#a855f7","heroCourseId":"","heroImageUrl":""},"_meta":{"order":["courses","learn","tests","profile","index"]}}	[{"id":"razorpay","name":"Razorpay","enabled":false,"displayName":"Pay with Razorpay","keyId":"","keySecret":""},{"id":"phonepay","name":"PhonePe","enabled":false,"displayName":"Pay with PhonePe","keyId":"","keySecret":""},{"id":"paytm","name":"Paytm","enabled":false,"displayName":"Pay with Paytm","keyId":"","keySecret":""},{"id":"stripe","name":"Stripe","enabled":false,"displayName":"Pay with Stripe","keyId":"","keySecret":""}]	f	t	{"canCreateCourses":true,"canEditCourses":true,"canDeleteCourses":true,"canManageLessons":true,"canViewStudents":true,"canViewEarnings":true,"canEditProfile":true,"canChangePassword":true}	f		587	f				t	twilio	7c2c940abe284573d6b3df747f43c236			ACe66e9e3fa7becc06c803e9e352450b5f	20	hi					https://22c0251e-02ef-4f6a-9506-a44f55318297-00-34vxfu69lzkpc.pike.replit.dev/api/uploads/06d86a53f1f1ad48cecde770.png									normal	{"branding":{"faviconUrl":"","navLogoUrl":"","footerLogoUrl":""},"heroSlides":[],"featuresSection":{"visible":true,"title":"Everything You Need to Succeed","subtitle":"A complete learning ecosystem built to take you from preparation to success.","items":[{"icon":"📺","title":"Live Classes","description":"Join real-time sessions with top educators and get doubts resolved instantly.","color":"blue"},{"icon":"🗄️","title":"QBank","description":"10,000+ curated questions with detailed solutions for every topic and exam.","color":"violet"},{"icon":"📋","title":"Mock Tests","description":"Simulate real exam conditions with AI-powered analytics and rankings.","color":"green"},{"icon":"🎬","title":"Recorded Courses","description":"Watch at your own pace, rewind and relearn until you're confident.","color":"rose"}]},"ctaSection":{"visible":true,"title":"Ready to start your journey?","subtitle":"Join today and get access to India's best educators.","buttonText":"Get Started Now","buttonLink":"/auth"},"whyChoose":{"title":"Why Choose Us?","subtitle":"We provide everything you need to succeed in your exams, designed by experts.","items":[{"icon":"▶️","title":"Interactive Live Classes","description":"Engage with top educators in real-time, ask doubts, and learn dynamically."},{"icon":"📖","title":"Structured Study Material","description":"Comprehensive notes, mind maps, and practice questions for every topic."},{"icon":"🏆","title":"All-India Mock Tests","description":"Benchmark your performance with thousands of students nationwide."}]},"hero":{"tagline":"Learn from India's Best Educators","subtitle":"Join millions learning UPSC, JEE, NEET, SSC & more","ctaPrimary":"Start Learning Free","ctaSecondary":"Explore Courses","badgeText":"Trusted by 2M+ Students","statsStudents":"2M+","statsCourses":"500+","statsEducators":"100+","statsStudentsLabel":"Students","statsRatingValue":"4.8/5","statsRatingLabel":"Rating","statsResultsValue":"Top","statsResultsLabel":"Results","card1Title":"Live Classes","card1Subtitle":"Starting at 9AM","card2Title":"Expert Faculty","card2Subtitle":"Top rankers"},"categories":[{"id":"1","name":"UPSC","icon":"🏛️","color":"#6C5CE7","enabled":true},{"id":"2","name":"IIT-JEE","icon":"⚗️","color":"#00B894","enabled":true},{"id":"3","name":"NEET","icon":"🩺","color":"#E17055","enabled":true},{"id":"4","name":"SSC","icon":"📋","color":"#0984E3","enabled":true},{"id":"5","name":"CA/CS","icon":"📊","color":"#FDCB6E","enabled":true},{"id":"6","name":"Banking","icon":"🏦","color":"#A29BFE","enabled":true}],"testimonials":[{"id":"1","name":"Rahul Sharma","text":"Amazing platform! Cleared UPSC in first attempt.","avatar":"","role":"IAS Officer 2023"},{"id":"2","name":"Priya Mehta","text":"Best JEE preparation platform I have used.","avatar":"","role":"IIT Delhi Student"},{"id":"3","name":"Amit Singh","text":"SSC preparation made easy and effective.","avatar":"","role":"SSC CGL Selected"}],"seo":{"metaTitle":"ShikshaLok — Learn from India's Best Educators","metaDescription":"India's best online learning platform. Prepare for UPSC, JEE, NEET, SSC & more with top educators.","keywords":"online learning, UPSC, JEE, NEET, SSC, education India"},"footer":{"copyright":"© 2024 ShikshaLok. All rights reserved.","tagline":"Empowering learners across India","description":"India's premier online learning platform for competitive exams. Transform your future with top educators.","socialLinks":{"twitter":"","instagram":"","youtube":"","telegram":""},"quickLinksTitle":"Quick Links","quickLinks":[{"title":"All Courses","url":""},{"title":"Dashboard","url":"/dashboard"},{"title":"Login","url":"/auth"}],"legalLinksTitle":"Legal","legalLinks":[{"title":"About Us","url":"/p/a"},{"title":"Contact","url":"/contact"},{"title":"Terms","url":"/terms"},{"title":"Privacy","url":"/privacy"}]},"announcement":{"enabled":false,"text":"New UPSC batch starting April 15 — limited seats!","link":"/courses"},"nav":{"links":[{"label":"Courses","href":"/courses"}],"studentLoginText":"Student Login","educatorLoginText":"Educator Login"},"featuredTitle":"Popular Courses","educatorsTitle":"Learn from the Best"}	1	2026-04-06 10:36:48.137+00	Learn, Grow, Suceed	Welcome back	Sign in to continue learning		#7B61FF	#9B8DFF	gpt-4o	0.7	1024	{"doubt_solver":true,"quiz_gen":true,"study_plan":true,"content_review":false,"plagiarism":false,"analytics_ai":true}
\.


--
-- Data for Name: test_questions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.test_questions (id, test_id, text, options, correct_index, explanation, subject, order_index, created_at) FROM stdin;
1	1	What is the derivative of sin(x)?	["cos(x)","-cos(x)","-sin(x)","tan(x)"]	0	The derivative of sin(x) is cos(x) by definition.	Mathematics	0	2026-04-06 02:57:04.344423+00
2	1	A body of mass 10 kg moves at 5 m/s. What is its kinetic energy?	["50 J","125 J","25 J","250 J"]	1	KE = ½mv² = ½ × 10 × 25 = 125 J	Physics	1	2026-04-06 02:57:04.348928+00
3	1	What is the hybridization of carbon in ethylene (C₂H₄)?	["sp³","sp²","sp","dsp²"]	1	Carbon in ethylene forms a double bond and is sp² hybridized.	Chemistry	2	2026-04-06 02:57:04.353703+00
4	1	Acceleration due to gravity on Earth's surface is approximately:	["8.9 m/s²","9.8 m/s²","10.8 m/s²","11.2 m/s²"]	1	g ≈ 9.8 m/s² at Earth's surface.	Physics	3	2026-04-06 02:57:04.357606+00
5	1	∫e^x dx = ?	["e^x + C","xe^x + C","e^(x+1)/(x+1) + C","e^x/x + C"]	0	The integral of e^x is e^x + C.	Mathematics	4	2026-04-06 02:57:04.362062+00
6	1	Which of the following is an aromatic compound?	["Cyclohexane","Benzene","Cyclopentane","1-Hexene"]	1	Benzene has 6π electrons and satisfies Hückel's rule.	Chemistry	5	2026-04-06 02:57:04.366353+00
7	2	Which organelle is known as the powerhouse of the cell?	["Nucleus","Ribosome","Mitochondria","Golgi apparatus"]	2	Mitochondria produces ATP through cellular respiration.	Biology	0	2026-04-06 02:57:04.370896+00
8	2	DNA replication is said to be:	["Conservative","Semi-conservative","Dispersive","Non-conservative"]	1	Each new molecule has one old and one new strand — semi-conservative.	Biology	1	2026-04-06 02:57:04.375265+00
9	2	Which type of cell division occurs in somatic cells?	["Meiosis I","Meiosis II","Mitosis","Amitosis"]	2	Mitosis produces identical daughter cells in somatic cells.	Biology	2	2026-04-06 02:57:04.379523+00
10	2	Photosynthesis takes place in:	["Mitochondria","Nucleus","Chloroplasts","Ribosomes"]	2	Chloroplasts contain chlorophyll for photosynthesis.	Biology	3	2026-04-06 02:57:04.383302+00
11	2	Which blood group is the universal donor?	["AB+","O-","A+","B-"]	1	O- red blood cells can be given to anyone.	Biology	4	2026-04-06 02:57:04.38742+00
12	3	sin(90°) = ?	["0","1","√2/2","√3/2"]	1	sin(90°) = 1 on the unit circle.	Mathematics	0	2026-04-06 02:57:04.391117+00
13	3	Sum of interior angles in a triangle?	["90°","180°","270°","360°"]	1	Interior angles of any triangle always sum to 180°.	Mathematics	1	2026-04-06 02:57:04.395356+00
14	3	f(x) = x², then f'(x) = ?	["2x²","x","2x","x/2"]	2	d/dx(x²) = 2x by the power rule.	Mathematics	2	2026-04-06 02:57:04.399104+00
15	3	log₁₀(1000) = ?	["2","3","4","10"]	1	log₁₀(10³) = 3.	Mathematics	3	2026-04-06 02:57:04.403535+00
16	3	Which of the following is a prime number?	["1","4","9","13"]	3	13 is divisible only by 1 and itself.	Mathematics	4	2026-04-06 02:57:04.40738+00
17	4	Electronic configuration of Na (Z=11)?	["2,8,1","2,8,2","2,7,2","2,9"]	0	Na: 1s²2s²2p⁶3s¹ → shells: 2,8,1	Chemistry	0	2026-04-06 02:57:04.411709+00
18	4	Acid present in vinegar?	["HCl","Citric acid","Acetic acid","H₂SO₄"]	2	Vinegar contains acetic acid (CH₃COOH).	Chemistry	1	2026-04-06 02:57:04.41659+00
19	4	pH of a neutral solution at 25°C?	["0","7","14","6"]	1	Neutral solution has equal H⁺ and OH⁻, giving pH = 7.	Chemistry	2	2026-04-06 02:57:04.420967+00
\.


--
-- Data for Name: tests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tests (id, title, subject, question_count, duration, difficulty, negative_marking, max_score, attempted_by, avg_score, status, created_at, updated_at) FROM stdin;
1	JEE Main Full Mock Test - Set 1	Physics, Chemistry, Mathematics	90	180	hard	t	300	12400	187	active	2026-04-06 02:57:04.258025+00	2026-04-06 02:57:04.258025+00
2	NEET Biology Quick Test	Biology	45	45	medium	t	180	8200	120	active	2026-04-06 02:57:04.258115+00	2026-04-06 02:57:04.258115+00
3	Mathematics Speed Test	Mathematics	30	30	easy	f	90	5600	65	active	2026-04-06 02:57:04.258211+00	2026-04-06 02:57:04.258211+00
4	Chemistry Inorganic Test	Chemistry	60	60	medium	t	240	3200	155	draft	2026-04-06 02:57:04.25853+00	2026-04-06 02:57:04.25853+00
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, name, last_name, email, mobile, address, city, state, pincode, qualification, role, status, email_verified, mobile_verified, xp, level, streak_days, enrolled_courses, avatar, password_hash, active_session_token, created_at, updated_at) FROM stdin;
3	Dr. Ananya Singh		ananya@example.com							educator	active	f	f	12000	24	45	0	\N	hash	\N	2026-04-06 02:57:04.206045+00	2026-04-06 02:57:04.206045+00
6	Prof. Raj Kumar		raj@example.com							educator	active	f	f	8500	17	30	0	\N	hash	\N	2026-04-06 02:57:04.220349+00	2026-04-06 02:57:04.220349+00
7	Admin User		admin@shikshaalok.com							admin	active	f	f	99999	99	365	0	\N	hash	\N	2026-04-06 02:57:04.225575+00	2026-04-06 02:57:04.225575+00
9	test	singh	test2@gmail.com	9896989696						student	active	t	t	0	1	0	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	7fbab415-20f3-4dea-824b-bed54bbcec8e	2026-04-06 09:00:27.254717+00	2026-04-06 09:00:27.254717+00
10	tttt	singh	test3@gmail.com	9871451397						student	active	t	t	0	1	0	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	f97053cf-a834-4fe9-b678-1fc05d4d04d3	2026-04-06 09:14:47.609289+00	2026-04-06 09:14:47.609289+00
11	amrita	singh	test4@gmail.com	9875696869						student	active	t	t	0	1	0	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	8e6a2307-f1b0-45ed-8105-1d9e9066ec52	2026-04-06 09:15:59.500618+00	2026-04-06 09:16:26.032+00
12	Ravindra	Singh	ravindersingh847227@gmail.com	9871453194						student	active	t	t	0	1	0	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	3b1854d8-1803-440c-9d43-6babd8e6859d	2026-04-06 09:19:13.595957+00	2026-04-06 09:19:35.102+00
15	Test	User	test.reregister@example.com	9876543210						student	active	t	t	0	1	0	0	\N	24571edb2018d2b61feeec821bf3d49e719662b4e0ea6b5db4e2e17a1af9dd15	443db634-1b57-4a30-b82f-0bb5d4c8a8a3	2026-04-06 10:30:09.79344+00	2026-04-06 10:30:09.909+00
8	ravindrae	singh	test@gmail.com	9856968659						student	active	t	t	0	1	0	0	\N	ed3f359fbe8a738dfe7fe1c0ccf4c8c0db04f767ffac3f3145ed885d4129b63f	5434ec89-8d61-49ff-a654-d4653d31eb0c	2026-04-06 03:16:17.694488+00	2026-04-06 16:04:46.587+00
\.


--
-- Name: automation_workflows_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.automation_workflows_id_seq', 1, false);


--
-- Name: certificates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.certificates_id_seq', 1, true);


--
-- Name: course_lessons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.course_lessons_id_seq', 31, true);


--
-- Name: courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.courses_id_seq', 12, true);


--
-- Name: custom_pages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.custom_pages_id_seq', 3, true);


--
-- Name: doubt_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.doubt_messages_id_seq', 1, false);


--
-- Name: doubts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.doubts_id_seq', 1, false);


--
-- Name: educator_bank_details_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.educator_bank_details_id_seq', 1, false);


--
-- Name: educator_features_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.educator_features_id_seq', 1, false);


--
-- Name: educator_payout_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.educator_payout_requests_id_seq', 1, false);


--
-- Name: educator_payouts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.educator_payouts_id_seq', 1, false);


--
-- Name: educators_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.educators_id_seq', 2, true);


--
-- Name: enrollments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.enrollments_id_seq', 2, true);


--
-- Name: feedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.feedback_id_seq', 1, false);


--
-- Name: live_chat_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.live_chat_messages_id_seq', 1, false);


--
-- Name: live_session_payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.live_session_payments_id_seq', 1, false);


--
-- Name: live_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.live_sessions_id_seq', 2, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 6, true);


--
-- Name: otps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.otps_id_seq', 4, true);


--
-- Name: qbank_attempts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.qbank_attempts_id_seq', 1, true);


--
-- Name: qbank_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.qbank_questions_id_seq', 2, true);


--
-- Name: qbank_quizzes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.qbank_quizzes_id_seq', 1, false);


--
-- Name: qbank_sub_categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.qbank_sub_categories_id_seq', 1, true);


--
-- Name: qbank_subjects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.qbank_subjects_id_seq', 10, true);


--
-- Name: recorded_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recorded_sessions_id_seq', 1, false);


--
-- Name: reels_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reels_id_seq', 1, true);


--
-- Name: scheduled_jobs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.scheduled_jobs_id_seq', 1, false);


--
-- Name: settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.settings_id_seq', 1, true);


--
-- Name: test_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.test_questions_id_seq', 19, true);


--
-- Name: tests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tests_id_seq', 4, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 16, true);


--
-- Name: automation_workflows automation_workflows_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.automation_workflows
    ADD CONSTRAINT automation_workflows_pkey PRIMARY KEY (id);


--
-- Name: certificates certificates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT certificates_pkey PRIMARY KEY (id);


--
-- Name: course_lessons course_lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_lessons
    ADD CONSTRAINT course_lessons_pkey PRIMARY KEY (id);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- Name: custom_pages custom_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_pages
    ADD CONSTRAINT custom_pages_pkey PRIMARY KEY (id);


--
-- Name: custom_pages custom_pages_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_pages
    ADD CONSTRAINT custom_pages_slug_unique UNIQUE (slug);


--
-- Name: doubt_messages doubt_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doubt_messages
    ADD CONSTRAINT doubt_messages_pkey PRIMARY KEY (id);


--
-- Name: doubts doubts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doubts
    ADD CONSTRAINT doubts_pkey PRIMARY KEY (id);


--
-- Name: educator_bank_details educator_bank_details_educator_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_bank_details
    ADD CONSTRAINT educator_bank_details_educator_id_unique UNIQUE (educator_id);


--
-- Name: educator_bank_details educator_bank_details_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_bank_details
    ADD CONSTRAINT educator_bank_details_pkey PRIMARY KEY (id);


--
-- Name: educator_features educator_features_educator_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_features
    ADD CONSTRAINT educator_features_educator_id_unique UNIQUE (educator_id);


--
-- Name: educator_features educator_features_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_features
    ADD CONSTRAINT educator_features_pkey PRIMARY KEY (id);


--
-- Name: educator_payout_requests educator_payout_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payout_requests
    ADD CONSTRAINT educator_payout_requests_pkey PRIMARY KEY (id);


--
-- Name: educator_payouts educator_payouts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payouts
    ADD CONSTRAINT educator_payouts_pkey PRIMARY KEY (id);


--
-- Name: educators educators_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educators
    ADD CONSTRAINT educators_email_unique UNIQUE (email);


--
-- Name: educators educators_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educators
    ADD CONSTRAINT educators_pkey PRIMARY KEY (id);


--
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (id);


--
-- Name: feedback feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);


--
-- Name: live_chat_messages live_chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_chat_messages
    ADD CONSTRAINT live_chat_messages_pkey PRIMARY KEY (id);


--
-- Name: live_session_payments live_session_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_session_payments
    ADD CONSTRAINT live_session_payments_pkey PRIMARY KEY (id);


--
-- Name: live_sessions live_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_sessions
    ADD CONSTRAINT live_sessions_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: otps otps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.otps
    ADD CONSTRAINT otps_pkey PRIMARY KEY (id);


--
-- Name: qbank_attempts qbank_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_attempts
    ADD CONSTRAINT qbank_attempts_pkey PRIMARY KEY (id);


--
-- Name: qbank_questions qbank_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_questions
    ADD CONSTRAINT qbank_questions_pkey PRIMARY KEY (id);


--
-- Name: qbank_quizzes qbank_quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_quizzes
    ADD CONSTRAINT qbank_quizzes_pkey PRIMARY KEY (id);


--
-- Name: qbank_sub_categories qbank_sub_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_sub_categories
    ADD CONSTRAINT qbank_sub_categories_pkey PRIMARY KEY (id);


--
-- Name: qbank_subjects qbank_subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_subjects
    ADD CONSTRAINT qbank_subjects_pkey PRIMARY KEY (id);


--
-- Name: recorded_sessions recorded_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recorded_sessions
    ADD CONSTRAINT recorded_sessions_pkey PRIMARY KEY (id);


--
-- Name: reels reels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reels
    ADD CONSTRAINT reels_pkey PRIMARY KEY (id);


--
-- Name: scheduled_jobs scheduled_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_jobs
    ADD CONSTRAINT scheduled_jobs_pkey PRIMARY KEY (id);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (id);


--
-- Name: test_questions test_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_questions
    ADD CONSTRAINT test_questions_pkey PRIMARY KEY (id);


--
-- Name: tests tests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tests
    ADD CONSTRAINT tests_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: course_lessons course_lessons_course_id_courses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_lessons
    ADD CONSTRAINT course_lessons_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: educator_bank_details educator_bank_details_educator_id_educators_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_bank_details
    ADD CONSTRAINT educator_bank_details_educator_id_educators_id_fk FOREIGN KEY (educator_id) REFERENCES public.educators(id) ON DELETE CASCADE;


--
-- Name: educator_payout_requests educator_payout_requests_educator_id_educators_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payout_requests
    ADD CONSTRAINT educator_payout_requests_educator_id_educators_id_fk FOREIGN KEY (educator_id) REFERENCES public.educators(id) ON DELETE CASCADE;


--
-- Name: educator_payouts educator_payouts_educator_id_educators_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educator_payouts
    ADD CONSTRAINT educator_payouts_educator_id_educators_id_fk FOREIGN KEY (educator_id) REFERENCES public.educators(id) ON DELETE CASCADE;


--
-- Name: enrollments enrollments_course_id_courses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_course_id_courses_id_fk FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: qbank_attempts qbank_attempts_quiz_id_qbank_quizzes_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_attempts
    ADD CONSTRAINT qbank_attempts_quiz_id_qbank_quizzes_id_fk FOREIGN KEY (quiz_id) REFERENCES public.qbank_quizzes(id) ON DELETE SET NULL;


--
-- Name: qbank_questions qbank_questions_sub_category_id_qbank_sub_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_questions
    ADD CONSTRAINT qbank_questions_sub_category_id_qbank_sub_categories_id_fk FOREIGN KEY (sub_category_id) REFERENCES public.qbank_sub_categories(id) ON DELETE SET NULL;


--
-- Name: qbank_questions qbank_questions_subject_id_qbank_subjects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_questions
    ADD CONSTRAINT qbank_questions_subject_id_qbank_subjects_id_fk FOREIGN KEY (subject_id) REFERENCES public.qbank_subjects(id) ON DELETE CASCADE;


--
-- Name: qbank_quizzes qbank_quizzes_subject_id_qbank_subjects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_quizzes
    ADD CONSTRAINT qbank_quizzes_subject_id_qbank_subjects_id_fk FOREIGN KEY (subject_id) REFERENCES public.qbank_subjects(id) ON DELETE CASCADE;


--
-- Name: qbank_sub_categories qbank_sub_categories_subject_id_qbank_subjects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qbank_sub_categories
    ADD CONSTRAINT qbank_sub_categories_subject_id_qbank_subjects_id_fk FOREIGN KEY (subject_id) REFERENCES public.qbank_subjects(id) ON DELETE CASCADE;


--
-- Name: test_questions test_questions_test_id_tests_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_questions
    ADD CONSTRAINT test_questions_test_id_tests_id_fk FOREIGN KEY (test_id) REFERENCES public.tests(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict iIIQDoTabkB1d5FrRbSvtmZh6CnZVRpCGKl0fdE6Z3sUjhSsUkxXZQlp014rG9e

