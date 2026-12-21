import config from "@payload-config";
import { getPayload } from "payload";
import { CONTACT_DEFAULTS, digitsOnly } from "@/lib/contactDefaults";

export type ContactDetails = {
  email: string;
  phone: string;
  /** Phone number with spaces removed, for tel: links */
  phoneLink: string;
  /** Digits only, for https://wa.me/<number> */
  whatsappNumber: string;
  address: string;
};

/** Contact details from Site Settings, falling back to defaults if a field is empty. */
export async function getContactDetails(): Promise<ContactDetails> {
  const payload = await getPayload({ config });
  const settings = await payload.findGlobal({ slug: "site-settings", depth: 0 });

  const email = settings.contact?.email || CONTACT_DEFAULTS.email;
  const phone = settings.contact?.phone || CONTACT_DEFAULTS.phone;
  const address = settings.contact?.address || CONTACT_DEFAULTS.address;

  return {
    email,
    phone,
    phoneLink: digitsOnly(phone, true),
    whatsappNumber: digitsOnly(settings.contact?.whatsapp || phone),
    address,
  };
}
