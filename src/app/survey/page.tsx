import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { validateStudentEmail, isAdminEmail } from "@/lib/auth-validation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SurveyWizard } from "@/components/SurveyWizard";
import { createAdminClient } from "@/lib/supabase/admin";
import { SURVEY_VERSION, IS_SURVEY_CLOSED } from "@/lib/survey-schema";
import Link from "next/link";
import { Lock } from "lucide-react";

export const metadata = {
  title: "Kuesioner — Grand Survey HIMALKOM 2026",
  description: "Formulir survei ketergantungan AI mahasiswa Ilmu Komputer IPB Angkatan 62.",
};

export const dynamic = "force-dynamic";

export default async function SurveyPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (IS_SURVEY_CLOSED) {
    let existingSubmissionId: string | null = null;
    const isAdmin = user?.email ? isAdminEmail(user.email) : false;

    if (user) {
      try {
        const admin = createAdminClient();
        const { data: versionRow } = await admin
          .from("survey_versions")
          .select("id")
          .eq("version", SURVEY_VERSION)
          .maybeSingle();

        if (versionRow) {
          const { data: existingSubmission } = await admin
            .from("survey_submissions")
            .select("id")
            .eq("user_id", user.id)
            .eq("survey_version_id", versionRow.id)
            .maybeSingle();

          if (existingSubmission) {
            existingSubmissionId = existingSubmission.id;
          }
        }
      } catch (checkErr) {
        console.warn("Could not check prior submission:", checkErr);
      }
    }

    return (
      <div className="min-h-screen flex flex-col bg-[#F7F7F2]">
        <Header />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E1E5DF] rounded p-8 text-center shadow-sm">
            <div className="w-12 h-12 rounded bg-[#FAF5EB] text-[#B88728] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#202522]">Survei Telah Ditutup</h1>
            <p className="mt-2 text-sm text-[#636B65] leading-relaxed">
              Periode pengisian Grand Survey HIMALKOM 2026 telah berakhir dan tidak lagi menerima responden baru. Terima kasih atas partisipasi Anda.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              {existingSubmissionId && (
                <Link
                  href={`/result/${existingSubmissionId}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#174C3C] rounded hover:bg-[#123B2F]"
                >
                  Lihat Hasil Saya
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#B88728] bg-[#FAF5EB] border border-[#D5A85B]/40 rounded hover:bg-[#FAF5EB]/80"
                >
                  Panel Admin
                </Link>
              )}
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#202522] bg-[#F7F7F2] border border-[#E1E5DF] rounded hover:bg-[#ECEEE9]"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !user) {
    redirect("/login");
  }

  // Verify email domain
  const validation = validateStudentEmail(user.email || "");
  if (!validation.isValid) {
    redirect(`/unauthorized-domain?email=${encodeURIComponent(user.email || "")}`);
  }

  // Check if respondent already submitted (non-admin can only submit once)
  const isAdmin = isAdminEmail(user.email);
  let existingSubmissionId: string | null = null;

  if (!isAdmin) {
    try {
      const admin = createAdminClient();
      const { data: versionRow } = await admin
        .from("survey_versions")
        .select("id")
        .eq("version", SURVEY_VERSION)
        .maybeSingle();

      if (versionRow) {
        const { data: existingSubmission } = await admin
          .from("survey_submissions")
          .select("id")
          .eq("user_id", user.id)
          .eq("survey_version_id", versionRow.id)
          .maybeSingle();

        if (existingSubmission) {
          existingSubmissionId = existingSubmission.id;
        }
      }
    } catch (checkErr) {
      console.warn("Could not check prior submission:", checkErr);
    }

    if (existingSubmissionId) {
      redirect(`/result/${existingSubmissionId}?already_submitted=1`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2]">
      <Header />
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <SurveyWizard userEmail={user.email || ""} isAdmin={isAdmin} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
