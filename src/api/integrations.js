import { base44 } from './base44Client';

export const Core = base44.integrations.Core;

export const SendEmail = base44.integrations.Core.SendEmail;

export const UploadFile = base44.integrations.Core.UploadFile;

// Stubs — these integrations are not available in the Supabase build.
// They log a warning instead of throwing to prevent runtime crashes.
const unsupported = (name) => async () => { console.warn(`${name} is not available`); return null; };
export const InvokeLLM = unsupported('InvokeLLM');
export const SendSMS = unsupported('SendSMS');
export const GenerateImage = unsupported('GenerateImage');
export const ExtractDataFromUploadedFile = unsupported('ExtractDataFromUploadedFile');






