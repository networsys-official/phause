import { redirect } from "next/navigation";

export default function LegacyRegisterPage() {
  redirect("/registration");
  return null;
}
