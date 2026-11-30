# Bala wristband hardware

Research notes for choosing, writing and locking NFC wristbands. See the
[roadmap](ROADMAP.md#1-validate-the-physical-wristbands) for the validation steps.

## Options

The initial band should store a stable HTTPS URL as an NDEF URI record. Profile
content belongs in the application/backend so it can change without rewriting
the band. The current demo URL is useful for experiments, not yet a permanent
production provisioning scheme.

| Option | Role in the project | Decision still needed |
| --- | --- | --- |
| NTAG213 wristbands | Candidate for short profile URLs; 144 bytes of user memory, with less available for NDEF payload after formatting. | Verify the actual URL fits and the delivered chip is genuine/compatible. |
| NTAG215 wristbands | Preferred candidate in the earlier prototype research; 504 bytes of user memory provides more room. | Test the batch and compare delivered cost, fit, and read/write reliability. |
| NTAG216 wristbands | Another chip in the NTAG21x family; a capacity alternative if needed. | No specific seller or batch was selected; extra capacity is not automatically useful for a short URL. |
| Phone writing | Use the phone's built-in NFC radio with a compatible tag-writing app. | Validate the complete workflow on the Samsung S26 Ultra; software cannot add NFC to a phone without an NFC radio. |
| Local Mac writing | Use a compatible USB NFC reader/writer and desktop software. ACR122U/ACR1252U were researched as options with NFC Tools Desktop. | Choose and test a reader only if desktop or batch provisioning needs it. |

### Historical Amazon.ca candidates

The following offers were recorded on **2026-10-21**, for Toronto delivery, before
tax. These are archived research figures, not current prices or availability.
Recheck the offer, chip specification, seller, and delivered total before ordering.

| Candidate | Recorded item price | Recorded shipping | Earlier assessment |
| --- | ---: | ---: | --- |
| [YARONGTECH NTAG215, 5 black wristbands](https://www.amazon.ca/dp/B09N3C1G39) | C$25.30 | C$5.54 | Preferred prototype candidate at the time; verify the received chip and locking behaviour. |
| [YARONGTECH NTAG213, 5 adjustable black wristbands](https://www.amazon.ca/dp/B077XDGZJ6) | C$31.21 | C$5.24 | Alternative; a customer report questioned the delivered chip, so verification is especially important. |

Earlier research rejected B0F4Y9X6WP because its NTAG213 title conflicted with
MF1 1k S50 specifications, and B0DB1QM26J because the actual deliverable offer was
much more expensive than the search price. Neither is a validated substitute.

### Writing and permanent locking

Genuine NTAG213/215/216 tags support irreversible hardware lock bits. Password
protection is not the same as permanent immutability. Test the chip-aware locking
process on a spare tag and verify it covers the relevant memory areas.

Locking fixes the bytes on the tag, including its URL; it does **not** freeze the
web profile, prevent copying the URL, or establish ownership. Keeping the URL on
a controlled domain allows profile and hosting updates after the band is locked.

Technical references from the original research:
[NXP NTAG213/215/216](https://www.nxp.com/products/NTAG213_215_216),
[NXP lock mechanism](https://docs.nxp.com/bundle/NTAG213_215_216/page/topics/static_lock_bytes_ntag21x.html),
[NFC Tools Desktop](https://www.wakdev.com/en/apps/nfc-tools-pc-mac), and
[tested readers](https://www.wakdev.com/en/apps/nfc-tools-pc-mac/nfc-readers-for-nfc-tools-pc-mac.html).
