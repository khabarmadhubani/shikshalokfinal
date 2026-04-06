--
-- PostgreSQL database dump
--

\restrict KDTZZrXR49Wu6KaAkwhyCkwv3PsLk1g5n8sxz8sEJnIj4YaFQT7rFubVEQeghcs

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

\unrestrict KDTZZrXR49Wu6KaAkwhyCkwv3PsLk1g5n8sxz8sEJnIj4YaFQT7rFubVEQeghcs

