"use client";
import { ErrorState } from "@/components/ui";
export default function Error({ error }: { error: Error; reset: () => void }) { return <ErrorState title="Itineraries could not be loaded" message={error.message} />; }
