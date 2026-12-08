import { useMemo } from 'react';
import { getCountries, getCountryCallingCode, isValidPhoneNumber as isPhoneValid, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import { useT } from '@/lib/i18n';

type PhoneInputProps = {
  country: CountryCode;
  number: string;
  onCountryChange: (country: CountryCode) => void;
  onNumberChange: (number: string) => void;
  testId?: string;
};

const countries = getCountries();

export function phoneParts(value: string): { country: CountryCode; number: string } {
  const parsed = parsePhoneNumberFromString(value) ?? parsePhoneNumberFromString(value, 'AE');
  return parsed?.country
    ? { country: parsed.country, number: parsed.nationalNumber }
    : { country: 'AE', number: value };
}

export function normalizePhoneNumber(country: CountryCode, number: string): string {
  const parsed = parsePhoneNumberFromString(number, country);
  return parsed?.isValid() ? parsed.number : '';
}

export function isValidPhoneNumber(country: CountryCode, number: string): boolean {
  return isPhoneValid(number, country);
}

function flag(country: CountryCode): string {
  return String.fromCodePoint(...country.split('').map((letter) => letter.charCodeAt(0) + 127397));
}

export function PhoneInput({ country, number, onCountryChange, onNumberChange, testId }: PhoneInputProps) {
  const { lang, t } = useT();
  const countryOptions = useMemo(() => {
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    const collator = new Intl.Collator(lang);
    return countries
      .map((code) => ({
        code,
        label: `+${getCountryCallingCode(code)} ${flag(code)} ${names.of(code) ?? code}`,
      }))
      .sort((a, b) => a.code === 'AE' ? -1 : b.code === 'AE' ? 1 : collator.compare(a.label, b.label));
  }, [lang]);

  return (
    <div className="flex gap-2" dir="ltr">
      <select
        data-testid={testId ? `${testId}-country` : undefined}
        aria-label={t('Country calling code', 'رمز الاتصال الدولي')}
        autoComplete="tel-country-code"
        value={country}
        onChange={(event) => onCountryChange(event.target.value as CountryCode)}
        className="h-10 w-[46%] min-w-0 rounded-xl border border-input bg-ivory/60 px-2 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/25 sm:w-[48%]"
      >
        {countryOptions.map((option) => (
          <option key={option.code} value={option.code}>{option.label}</option>
        ))}
      </select>
      <input
        data-testid={testId}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        aria-label={t('Mobile number', 'رقم الجوال')}
        maxLength={32}
        placeholder={country === 'AE' ? '50 123 4567' : t('Phone number', 'رقم الهاتف')}
        value={number}
        onChange={(event) => onNumberChange(event.target.value)}
        className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-ivory/60 px-3 text-sm text-forest outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25"
      />
    </div>
  );
}
