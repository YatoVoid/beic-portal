CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"type" text NOT NULL,
	"position" text NOT NULL,
	"organization" text NOT NULL,
	"period_label" text DEFAULT '' NOT NULL,
	"from_date" text DEFAULT '' NOT NULL,
	"to_date" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "common_app_profiles" (
	"student_id" uuid PRIMARY KEY NOT NULL,
	"date_completed" text DEFAULT '' NOT NULL,
	"dob" text DEFAULT '' NOT NULL,
	"home_address" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"languages" text DEFAULT '' NOT NULL,
	"visa_number" text DEFAULT '' NOT NULL,
	"visa_issued" text DEFAULT '' NOT NULL,
	"parents_marital_status" text DEFAULT '' NOT NULL,
	"mother_first_name" text DEFAULT '' NOT NULL,
	"mother_surname" text DEFAULT '' NOT NULL,
	"mother_email" text DEFAULT '' NOT NULL,
	"mother_phone" text DEFAULT '' NOT NULL,
	"mother_occupation" text DEFAULT '' NOT NULL,
	"mother_education_level" text DEFAULT '' NOT NULL,
	"mother_institution" text DEFAULT '' NOT NULL,
	"father_first_name" text DEFAULT '' NOT NULL,
	"father_surname" text DEFAULT '' NOT NULL,
	"father_email" text DEFAULT '' NOT NULL,
	"father_phone" text DEFAULT '' NOT NULL,
	"father_occupation" text DEFAULT '' NOT NULL,
	"father_education_level" text DEFAULT '' NOT NULL,
	"father_institution" text DEFAULT '' NOT NULL,
	"high_school_entry" text DEFAULT '' NOT NULL,
	"graduation_date" text DEFAULT '' NOT NULL,
	"high_school_name" text DEFAULT '' NOT NULL,
	"graduating_class_size" integer DEFAULT 0 NOT NULL,
	"gpa" numeric(4, 2) DEFAULT '0' NOT NULL,
	"gpa_type" text DEFAULT 'unweighted' NOT NULL,
	"career_interest" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exam_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"label" text NOT NULL,
	"date" text DEFAULT '' NOT NULL,
	"score" text DEFAULT '' NOT NULL,
	"detail" jsonb,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"school_name" text NOT NULL,
	"city_country" text DEFAULT '' NOT NULL,
	"curriculum" text DEFAULT '' NOT NULL,
	"from_date" text NOT NULL,
	"to_date" text NOT NULL,
	"subjects" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "siblings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"surname" text NOT NULL,
	"dob" text DEFAULT '' NOT NULL,
	"grade_or_year" text DEFAULT '' NOT NULL,
	"school" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'missing' NOT NULL,
	"file_name" text,
	"storage_path" text,
	"uploaded_at" timestamp with time zone,
	"uploaded_by_user_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"full_name" text NOT NULL,
	"grade" text NOT NULL,
	"photo_initials" text NOT NULL,
	"avatar_updated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "university_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"name" text NOT NULL,
	"cycle" text DEFAULT 'RD' NOT NULL,
	"status" text DEFAULT 'Not Started' NOT NULL,
	"due_date" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"full_name" text NOT NULL,
	"avatar_updated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "common_app_profiles" ADD CONSTRAINT "common_app_profiles_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_records" ADD CONSTRAINT "exam_records_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_records" ADD CONSTRAINT "school_records_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "siblings" ADD CONSTRAINT "siblings_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_documents" ADD CONSTRAINT "student_documents_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_documents" ADD CONSTRAINT "student_documents_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "university_applications" ADD CONSTRAINT "university_applications_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;