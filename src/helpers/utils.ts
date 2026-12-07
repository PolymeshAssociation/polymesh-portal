import { Polymesh } from '@polymeshassociation/polymesh-sdk';

// A field holding the delimiter, a quote or a line break is quoted, with its
// quotes doubled, as RFC 4180 has it
const toCsvField = (value: string, delimiter: string) =>
  value.includes(delimiter) || /["\r\n]/.test(value)
    ? `"${value.replace(/"/g, '""')}"`
    : value;

// Each row is a list of fields in the order of `headings`
export const downloadCSV = (
  rows: string[][],
  headings: string[],
  filename: string,
  delimiter = ',',
) => {
  const csvContent = [headings, ...rows]
    .map((row) =>
      row.map((field) => toCsvField(field, delimiter)).join(delimiter),
    )
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

export const validateDid = async (did: string, sdk: Polymesh) => {
  if (!did) {
    return { isValid: false, error: 'Identity DID is required' };
  }

  try {
    const isValid = await sdk.identities.isIdentityValid({
      identity: did,
    });
    if (!isValid) {
      return { isValid: false, error: 'Identity DID does not exist' };
    }
    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: 'Invalid Identity DID' };
  }
};
