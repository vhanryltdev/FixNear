# Philippine administrative records

[index.json](./index.json) is an unchanged copy of the index from the
[ph-psgc 2026-Q2 dataset](https://github.com/Tenasia/ph-psgc), published for the
Philippine Statistics Authority PSGC release dated 30 June 2026.

Source of records: [Philippine Statistics Authority](https://psa.gov.ph/classification/psgc).
Pinned distribution URL: <https://cdn.jsdelivr.net/gh/Tenasia/ph-psgc@2026-Q2/psgc/index.json>.

The index includes 18 regions, provinces/equivalent administrative areas, and
independent cities. The app loads the selected administrative area's cities and
barangays from the same pinned distribution and caches them locally. It does not
infer a province for NCR or independent cities. Manila district labels are kept
where supplied by the dataset to distinguish barangays with the same name.

No coordinates, map points, or private addresses are included in this integration.
The dataset is pinned deliberately: update the index, CDN version, storage cache
version, and tests together after reviewing a newer PSA release. This third-party
distribution is not a PSA-operated API; first-time area loading requires network
access. Existing cached areas remain available offline.
