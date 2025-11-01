# Apple Wallet Integration Setup Guide

## Overview
The Apple Wallet integration is now implemented with API infrastructure. To generate actual `.pkpass` files that can be added to Apple Wallet, you need to complete the Apple Developer setup.

## Current Implementation Status

✅ **Completed:**
- Pass generation API (`/api/apple-wallet/pass`)
- Web service endpoints for device registration
- Pass storage in database
- Admin UI for managing passes
- Integration with member search

⏳ **Requires Apple Developer Setup:**
- Actual `.pkpass` file generation (requires certificates)
- Pass signing with Apple certificates
- Push notification updates

## Setup Steps

### 1. Apple Developer Account
- Sign up for Apple Developer Program ($99/year)
- Access: https://developer.apple.com/programs/

### 2. Create Pass Type ID
1. Go to Apple Developer Portal → Certificates, Identifiers & Profiles
2. Click "Identifiers" → "+" → "Pass Type IDs"
3. Register a new Pass Type ID (e.g., `pass.com.yourcompany.tasteos.loyalty`)
4. Enable the Pass Type ID

### 3. Create Pass Certificate
1. In the Pass Type ID you created, click "Configure"
2. Generate a Certificate Signing Request (CSR) from Keychain Access
3. Upload the CSR and download the `.cer` file
4. Convert `.cer` to `.p12`:
   ```bash
   # Double-click .cer to add to Keychain
   # Export from Keychain as .p12 with password
   ```

### 4. Download WWDR Certificate
1. Download Apple Worldwide Developer Relations Intermediate Certificate
2. URL: https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer
3. Convert to PEM format if needed

### 5. Environment Variables
Add to your `.env`:
```env
APPLE_PASS_TYPE_ID=pass.com.yourcompany.tasteos.loyalty
APPLE_TEAM_ID=YOUR_TEAM_ID
APPLE_PASS_CERTIFICATE_PATH=/path/to/pass.p12
APPLE_PASS_CERTIFICATE_PASSWORD=your_certificate_password
APPLE_WWDR_CERTIFICATE_PATH=/path/to/wwdr.pem
```

### 6. Install Pass Signing Library
```bash
npm install node-passbook
# or
npm install @wallet/passkit-signer
```

### 7. Update Pass Generator
Update `lib/apple-wallet/pass-generator.ts` to use the signing library:

```typescript
import * as passbook from 'node-passbook'

// Sign and create .pkpass file
const pass = passbook.createPass({
  // ... pass data
})

const cert = fs.readFileSync(process.env.APPLE_PASS_CERTIFICATE_PATH)
const key = fs.readFileSync(process.env.APPLE_PASS_CERTIFICATE_PATH)
const wwdr = fs.readFileSync(process.env.APPLE_WWDR_CERTIFICATE_PATH)

const signedPass = pass.sign(cert, key, wwdr, process.env.APPLE_PASS_CERTIFICATE_PASSWORD)
```

## API Endpoints

### Generate Pass
```
POST /api/apple-wallet/pass
Body: { loyalty_card_id: "uuid" }
```

### Get Pass File
```
GET /api/apple-wallet/pass/[serialNumber].pkpass
```

### Device Registration (Apple calls this)
```
POST /api/apple-wallet/v1/devices/[deviceId]/registrations/[passTypeId]
```

### Pass Updates (Push notifications)
Apple will call your web service when pass needs updating.

## Testing

1. Generate a pass via API or admin UI
2. Download the `.pkpass` file
3. Email it to an iPhone or open on iPhone Safari
4. iOS will prompt to add to Wallet

## Resources
- [Apple Wallet Pass Design](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/)
- [Pass Type ID Setup](https://developer.apple.com/documentation/walletpasses/creating_a_pass_type_id)
- [node-passbook Library](https://github.com/assaf/node-passbook)

