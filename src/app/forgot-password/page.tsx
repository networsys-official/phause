import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#02070c] px-4 py-8">
      <section className="w-full max-w-[430px] rounded-[26px] border border-white/[0.1] bg-[#091720]/95 px-5 py-7 shadow-[0_32px_120px_rgba(0,0,0,0.65)] sm:px-8 sm:py-8">
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
