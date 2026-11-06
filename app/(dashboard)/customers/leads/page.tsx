import { redirect } from "next/navigation";

export default function CustomersLeadsPage() {
  redirect("/lead?source=provided");
}
