export interface ReferenceOption {
  _id: string;
  name: string;
  code?: string;
  cityId?: string | { name?: string; cityId?: string };
  iataCode?: string;
  timezone?: string;
  countryId?: string | { _id: string };
}

export interface ReferenceSelectProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  error?: string;
  name: string;
}
