"use client";

import { useState } from "react";
import { CitySelect, CountrySelect } from "@/components/reference";
import { Button, FormField, Input } from "@/components/ui";

export interface ExploreFilters {
  q?: string;
  minDays?: string;
  maxDays?: string;
  countryId?: string;
  cityId?: string;
}

export function ExploreSearchFilters({
  initialValues,
  fieldErrors,
}: {
  initialValues: ExploreFilters;
  fieldErrors?: Record<string, string | undefined>;
}) {
  const [countryId, setCountryId] = useState(initialValues.countryId ?? "");
  const [cityId, setCityId] = useState(initialValues.cityId ?? "");

  return (
    <form noValidate action="/explore" method="get" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <FormField label="Search" htmlFor="explore-query" error={fieldErrors?.q}>
          <Input
            id="explore-query"
            name="q"
            defaultValue={initialValues.q}
            placeholder="Title, country, or city"
          />
        </FormField>
        <FormField label="Minimum days" htmlFor="min-days" error={fieldErrors?.minDays}>
          <Input
            id="min-days"
            name="minDays"
            type="number"
            min="0"
            step="1"
            defaultValue={initialValues.minDays}
          />
        </FormField>
        <FormField label="Maximum days" htmlFor="max-days" error={fieldErrors?.maxDays}>
          <Input
            id="max-days"
            name="maxDays"
            type="number"
            min="0"
            step="1"
            defaultValue={initialValues.maxDays}
          />
        </FormField>
        <CountrySelect
          name="countryId"
          label="Country"
          value={countryId}
          onChange={(value) => {
            setCountryId(value);
            setCityId("");
          }}
          error={fieldErrors?.countryId}
        />
        <CitySelect
          name="cityId"
          label="City"
          countryId={countryId || undefined}
          value={cityId}
          onChange={setCityId}
          error={fieldErrors?.cityId}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="accent">Search itineraries</Button>
      </div>
    </form>
  );
}
