# SWEETO DOCs — Privacy, Data Retention & Electronic Signatures

## Jurisdictional Compliance
SWEETO DOCs targets users in Côte d'Ivoire, West Africa, Europe, and worldwide. Data handling is designed with respect for:
- **Côte d'Ivoire Law No. 2013-450** on the protection of personal data (lawful basis, purpose limitation, minimization, retention limits, user rights of access, rectification, and deletion).
- **EU GDPR** principles for international users.

## Data Minimization & Processing Policies
1. **Guest Mode First:** Users can build and preview documents without creating an account; local drafts remain in browser storage until the user chooses to sign up or export.
2. **AI Processing Disclosure:** Uploaded text or images sent to AI features (CV improvement, Visa letter drafting, OCR fallback) are processed strictly for the user's request (`store: false` on Gemini Interactions API) and are not used to train public models.
3. **Private Document Isolation:** Private documents belong strictly to the owning user or authorized workspace members. Administrators must not have unrestricted browsing access to private user document contents.
4. **User Rights (Stage 2):** Full account deletion (cascading DB + storage cleanup) and full personal data export (JSON/ZIP) will be available in Account Settings before commercial launch.
5. **Retention & Cleanup:** Temporary uploads and expired share links are purged automatically on scheduled lifecycle policies.

## Electronic Signatures Notice
SWEETO DOCs provides **ordinary electronic signatures** (drawn, typed, or image-stamped signatures flattened into PDFs). The platform must clearly state that ordinary electronic signatures are **not** legally qualified digital signatures (eIDAS QES / certified PKI) and should not be represented as legally binding where a notarized or qualified signature is required by law.
