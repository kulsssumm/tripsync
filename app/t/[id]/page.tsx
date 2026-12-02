import { Suspense } from "react";
import { Splash } from "@/components/ui";
import TripClient from "./TripClient";

export default function Page() {
  return (
    <Suspense fallback={<Splash />}>
      <TripClient />
    </Suspense>
  );
}
