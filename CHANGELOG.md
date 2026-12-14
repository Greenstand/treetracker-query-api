## [1.75.17](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.16...v1.75.17) (2026-12-14)

### Bug Fixes

- use bound parameters in the query repositories ([26079d0](https://github.com/Greenstand/treetracker-query-api/commit/26079d0dcfd62f4dfca66905b872a7d0adbbf155))

## [1.75.16](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.15...v1.75.16) (2026-12-09)

### Bug Fixes

- **routes:** answer with a fixed set of fields for each object ([deefc8c](https://github.com/Greenstand/treetracker-query-api/commit/deefc8cbac9232ccd89f81cc84fb8fbccbee3e27)), closes [#407](https://github.com/Greenstand/treetracker-query-api/issues/407)
- **routes:** keep a stable order in the planter and grower lists ([71ee9d3](https://github.com/Greenstand/treetracker-query-api/commit/71ee9d368b315332300bbb86d82a5b2b187003f1))

## [1.75.15](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.14...v1.75.15) (2026-12-06)

### Performance Improvements

- answer the trees of a large organization from a kept total and an early-stop list ([0c228dc](https://github.com/Greenstand/treetracker-query-api/commit/0c228dc5223c02ad4a5a4633aac1a948e97dabfc)), closes [Greenstand/treetracker-web-map-client#1922](https://github.com/Greenstand/treetracker-web-map-client/issues/1922)
- keep the total of a large organization for 24 hours ([b0007bb](https://github.com/Greenstand/treetracker-query-api/commit/b0007bb5e1abeab512e5b86f2b4a462a5512917f)), closes [Greenstand/treetracker-web-map-client#1922](https://github.com/Greenstand/treetracker-web-map-client/issues/1922)

## [1.75.14](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.13...v1.75.14) (2026-12-05)

### Performance Improvements

- count wallet tokens only against the continent rows ([b622b7b](https://github.com/Greenstand/treetracker-query-api/commit/b622b7b173a999753b11b046d4a0ef1884df0418))

## [1.75.13](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.12...v1.75.13) (2026-12-05)

### Performance Improvements

- read the organization ids before the statements of an organization ([d85e8a9](https://github.com/Greenstand/treetracker-query-api/commit/d85e8a92f66adddf5fb59669c470c6b94f482736))

## [1.75.12](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.11...v1.75.12) (2026-12-05)

### Performance Improvements

- **gis:** nearest at zoom 14 and less also stops at the time limit ([c979b04](https://github.com/Greenstand/treetracker-query-api/commit/c979b0435a8f9726a7a49b8f2008e246f5dbaf07))

## [1.75.11](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.10...v1.75.11) (2026-12-04)

### Performance Improvements

- **gis:** nearest at zoom 15 and more reads the trees of the filter first and stops at 5 s ([609e858](https://github.com/Greenstand/treetracker-query-api/commit/609e8580e12c300888d7c60d798a5a5cc097f58b))

## [1.75.10](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.9...v1.75.10) (2026-12-03)

### Performance Improvements

- **wallets:** find a wallet by its id or name with the wallet indexes ([0637bbd](https://github.com/Greenstand/treetracker-query-api/commit/0637bbde56804b0625f5252e0dadd13973c81530))

## [1.75.9](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.8...v1.75.9) (2026-12-03)

### Reverts

- Revert "fix(database): stop each statement after 30 s" ([f0b5ae3](https://github.com/Greenstand/treetracker-query-api/commit/f0b5ae39ae6306d0ab379142b6ae860c75355dac))

## [1.75.8](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.7...v1.75.8) (2026-12-02)

### Bug Fixes

- **database:** stop each statement after 30 s ([b628072](https://github.com/Greenstand/treetracker-query-api/commit/b62807230dda871167796acfab6f0da06f6b7803))

## [1.75.7](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.6...v1.75.7) (2026-12-02)

### Performance Improvements

- **organizations:** read the trees and planters of an organization with indexed lookups ([e7328a1](https://github.com/Greenstand/treetracker-query-api/commit/e7328a1e410ec6321029dc190f3483c188c81b14))

## [1.75.6](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.5...v1.75.6) (2026-11-19)

### Bug Fixes

- **database:** turn on TCP keepalive for the database connections ([e44c311](https://github.com/Greenstand/treetracker-query-api/commit/e44c311b9aceb8ca0d3d0b7844e0fea38c61accb)), closes [#415](https://github.com/Greenstand/treetracker-query-api/issues/415)

## [1.75.5](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.4...v1.75.5) (2026-10-23)

### Bug Fixes

- **deploy:** set the prod query API database pool back to 5 ([81eff2b](https://github.com/Greenstand/treetracker-query-api/commit/81eff2b3544e436f7533286d4baf1f9fc6d7eb49))

## [1.75.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.3...v1.75.4) (2026-10-19)

### Bug Fixes

- **deploy:** give the prod query API 20 database connections and resource limits ([8a57532](https://github.com/Greenstand/treetracker-query-api/commit/8a5753287a62d3fd8f1f8554190ebb2f0b1fabc5))

## [1.75.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.2...v1.75.3) (2026-10-19)

### Bug Fixes

- **trees:** let the token index work on tree lookups ([c5e858f](https://github.com/Greenstand/treetracker-query-api/commit/c5e858f3d451535bf253157f11a09c1058e60099)), closes [#404](https://github.com/Greenstand/treetracker-query-api/issues/404)

## [1.75.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.1...v1.75.2) (2026-10-17)

### Bug Fixes

- **organizations:** parse ids only when the caller sends it ([89268eb](https://github.com/Greenstand/treetracker-query-api/commit/89268ebf4a97ef418e27523d569ad351df1c7b5b))

## [1.75.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.75.0...v1.75.1) (2026-06-22)

### Bug Fixes

- improve null check for wallet retrieval in WalletsRepository ([2a45c09](https://github.com/Greenstand/treetracker-query-api/commit/2a45c09a7165d806d5aca86ce397ef82611d4167))

# [1.75.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.74.1...v1.75.0) (2025-02-24)

### Bug Fixes

- add limit to tree query by geometry ([70926eb](https://github.com/Greenstand/treetracker-query-api/commit/70926eb7644d1e9ff5687afdbebe16031557eb55))
- change geometry input format to geojson array ([fd50334](https://github.com/Greenstand/treetracker-query-api/commit/fd5033457a09a6ce43e3a6c5f9078352b31b29a2))

### Features

- add filter by geom for trees route ([97f583e](https://github.com/Greenstand/treetracker-query-api/commit/97f583ef0143e8284f748848fecb68b56f197125))

## [1.74.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.74.0...v1.74.1) (2025-02-03)

### Bug Fixes

- lint error ([b6be004](https://github.com/Greenstand/treetracker-query-api/commit/b6be00408626695ba568558599a1033038bcf49d))

# [1.74.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.73.0...v1.74.0) (2024-10-10)

### Bug Fixes

- fixed YAML grammar errors ([1f5d28e](https://github.com/Greenstand/treetracker-query-api/commit/1f5d28ef60ea69237eeff4fb9059497913502fba))
- update Node.js version to 20.8.1 for semantic-release ([53bae3a](https://github.com/Greenstand/treetracker-query-api/commit/53bae3ab1248041bedb21937f57516b719ce25fb))

### Features

- add Node v20 to pull request CI ([#381](https://github.com/Greenstand/treetracker-query-api/issues/381)) ([168d9e1](https://github.com/Greenstand/treetracker-query-api/commit/168d9e1f6d169c5d7471c81021c50a689268933d))
- added /stakeholder/stakeholder_id endpoint ([9f2625b](https://github.com/Greenstand/treetracker-query-api/commit/9f2625b8b499bed3bd07c098829febcaa8435192))
- update api documentation yaml (tree and capture response objects) ([0abe26f](https://github.com/Greenstand/treetracker-query-api/commit/0abe26ffd34d3c945a4b721d7b579c52cf310ea5))
- update openapi documentation for grower_account endpoint ([e282e8f](https://github.com/Greenstand/treetracker-query-api/commit/e282e8f12ba4fd81cd88cefdd58f6dbdfa4a5892))

# [1.73.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.72.0...v1.73.0) (2024-01-10)

### Features

- added session id filter for capture and raw capture ([96b67f8](https://github.com/Greenstand/treetracker-query-api/commit/96b67f86045bf8991eaad02a04765cabc7f65c02))
- improve Joi validation for session_id on /v2/captures and /raw-captures ([c616f52](https://github.com/Greenstand/treetracker-query-api/commit/c616f5228a9ed9c046122191e199ae5e6d19f7e3))

# [1.72.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.71.0...v1.72.0) (2023-11-14)

### Features

- add more detail to Joi validatin of organization ids ([7c1dabb](https://github.com/Greenstand/treetracker-query-api/commit/7c1dabb99a8832cbd24081fe2df77f6644f694ef))
- add more detail to Joi validation of organization_id array ([5e1f29c](https://github.com/Greenstand/treetracker-query-api/commit/5e1f29c2b690acde16e329955d1666928a2e25f4))
- fix merge errors ([f5516ed](https://github.com/Greenstand/treetracker-query-api/commit/f5516edfb819962ab23cbe1cf973c9b2092ddd42))

# [1.71.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.7...v1.71.0) (2023-11-13)

### Bug Fixes

- contract ids to be type string ([43b4a69](https://github.com/Greenstand/treetracker-query-api/commit/43b4a69779897690a9390eaf0bbad167133de11e))
- ids should be strings ([a54e2b9](https://github.com/Greenstand/treetracker-query-api/commit/a54e2b9da1bc6c20c692e1e23f581df5207b7781))

### Features

- add contract query ([95e3dea](https://github.com/Greenstand/treetracker-query-api/commit/95e3dea32f6b55fb3ce6374bd53536bea028893a))
- add contract query ([3d59b8d](https://github.com/Greenstand/treetracker-query-api/commit/3d59b8da5be5723794fceabc95a00a9e3a269aff))
- update contract query result format ([7f264ed](https://github.com/Greenstand/treetracker-query-api/commit/7f264edc8c2b16c7560e52bc7b34494e3c8872d9))
- update contract query result format ([272ec97](https://github.com/Greenstand/treetracker-query-api/commit/272ec9740ed07b703646d9846f70bc4be3313af6))

## [1.70.7](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.6...v1.70.7) (2023-10-21)

### Bug Fixes

- added new type allowance for organization_id ([494e17b](https://github.com/Greenstand/treetracker-query-api/commit/494e17b8d694ee0489e96bf047e38164639a2e59))

## [1.70.6](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.5...v1.70.6) (2023-10-04)

### Bug Fixes

- queryFormatter ([6a33308](https://github.com/Greenstand/treetracker-query-api/commit/6a33308ed4adf7315066dbcbf272c933e0ca08d7))

## [1.70.5](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.4...v1.70.5) (2023-09-27)

### Bug Fixes

- species v2 ([7883430](https://github.com/Greenstand/treetracker-query-api/commit/788343072c25ae8a0d0936ffbbba3cea0b911128))

## [1.70.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.3...v1.70.4) (2023-09-16)

### Bug Fixes

- do not display inactive trees, and throw 404 error ([9bafbf6](https://github.com/Greenstand/treetracker-query-api/commit/9bafbf6f3b8691f56fd0a374912444394cfb0d2a))

## [1.70.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.2...v1.70.3) (2023-08-16)

### Bug Fixes

- species total bug ([70a64ab](https://github.com/Greenstand/treetracker-query-api/commit/70a64abd2995806fc50f3fa494d079d265a7323d))

## [1.70.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.1...v1.70.2) (2023-08-16)

### Bug Fixes

- bug with total by a commit ([32df39a](https://github.com/Greenstand/treetracker-query-api/commit/32df39a98cd8673d71602bbb8c4471c38ec53ba6))

## [1.70.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.70.0...v1.70.1) (2023-07-31)

### Bug Fixes

- trigger deployment ([4f6e363](https://github.com/Greenstand/treetracker-query-api/commit/4f6e363bc6419f3e4afcad368d289a80af1b07a2))

# [1.70.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.69.2...v1.70.0) (2023-07-19)

### Features

- trees/uuid ([4ea7d2c](https://github.com/Greenstand/treetracker-query-api/commit/4ea7d2cd55a6565f72acc22ebba3f10d25275869))

## [1.69.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.69.1...v1.69.2) (2023-07-04)

### Bug Fixes

- minor update ([ffd264a](https://github.com/Greenstand/treetracker-query-api/commit/ffd264a0f78d003fb004eef6759ef53032b01994))
- wallet about ([481707d](https://github.com/Greenstand/treetracker-query-api/commit/481707d0d434fc47b4acfecff9bb469b403ef453))

## [1.69.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.69.0...v1.69.1) (2023-06-15)

### Bug Fixes

- shows only acitve trees for GET /tokens ([7cdeb02](https://github.com/Greenstand/treetracker-query-api/commit/7cdeb02c4deaab7443119a5e3c5a28efed984864)), closes [#322](https://github.com/Greenstand/treetracker-query-api/issues/322)

# [1.69.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.68.2...v1.69.0) (2023-06-04)

### Features

- neartest wallet case ([8e1182a](https://github.com/Greenstand/treetracker-query-api/commit/8e1182a96a7c6d766ddae8add2affd376dcbf7f7))

## [1.68.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.68.1...v1.68.2) (2023-06-03)

### Bug Fixes

- support wallet name, map name, format mistake ([b4cb0b6](https://github.com/Greenstand/treetracker-query-api/commit/b4cb0b62fbf9d69aff98585129dabe400b65f010))

## [1.68.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.68.0...v1.68.1) (2023-06-03)

### Bug Fixes

- bound is wrong to limit the neearest request ([b76abf3](https://github.com/Greenstand/treetracker-query-api/commit/b76abf35c4461d17260a1886f498c5f01ca5ad76))

# [1.68.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.67.4...v1.68.0) (2023-06-02)

### Features

- git location nearest ([a6bec57](https://github.com/Greenstand/treetracker-query-api/commit/a6bec57ae092529068fd902e6d63d0b4851c3f11))

## [1.67.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.67.3...v1.67.4) (2023-05-27)

### Bug Fixes

- version trigger ([cc24027](https://github.com/Greenstand/treetracker-query-api/commit/cc24027f9ced7a3aee66f8bbf703cc21394206b9))

## [1.67.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.67.2...v1.67.3) (2023-05-27)

### Bug Fixes

- wrong planter count ([14dae92](https://github.com/Greenstand/treetracker-query-api/commit/14dae9219a6baf4504e596969cc9615583822bb9))
- wrong tree count ([e7b4cab](https://github.com/Greenstand/treetracker-query-api/commit/e7b4cab29273beea9e7ed1f2dd74372f66e4c67e))

## [1.67.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.67.1...v1.67.2) (2023-05-20)

### Bug Fixes

- remove `v2` and let's the client to decide the version number ([bb8e730](https://github.com/Greenstand/treetracker-query-api/commit/bb8e730ceea2a09d7a2636605d859e8f053fcb31))

## [1.67.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.67.0...v1.67.1) (2023-05-04)

### Bug Fixes

- uuid capital problem ([fac9485](https://github.com/Greenstand/treetracker-query-api/commit/fac9485658f4b83af814d701ef32dd8ae4958dbd))

# [1.67.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.66.0...v1.67.0) (2023-04-25)

### Features

- add grower_reference_id as a filter field for captures ([b6bea8c](https://github.com/Greenstand/treetracker-query-api/commit/b6bea8cd210a6869b312d95b119c2bbed65cdee8))
- add grower_reference_id as a filter field for verify ([3a8b1cc](https://github.com/Greenstand/treetracker-query-api/commit/3a8b1ccdb9fc6d03e0b4126e022d77a6679286ef))
- add reference_id as a valid field for growers query ([a92728a](https://github.com/Greenstand/treetracker-query-api/commit/a92728aa0d18ceee060aa60115edf30a45552a7f))

# [1.66.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.65.0...v1.66.0) (2023-04-25)

### Features

- make results of captures query distinct to avoid duplicates ([7d99679](https://github.com/Greenstand/treetracker-query-api/commit/7d996798bfbf8cfd66678e12c4061c84709883f3))

# [1.65.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.64.0...v1.65.0) (2023-03-29)

### Bug Fixes

- add 'total' to wallets api response ([61bf6ac](https://github.com/Greenstand/treetracker-query-api/commit/61bf6ac678191500d013940e9a6c697512e715d9))
- remove distinct from select of wallets ([5118377](https://github.com/Greenstand/treetracker-query-api/commit/5118377137ea3477c032bfa6e9d5e4a279446dfc))
- update return value type ([1609643](https://github.com/Greenstand/treetracker-query-api/commit/160964351daf20e5236cf40ad5bc0f02af20404d))

### Features

- add wallets api ([4601cce](https://github.com/Greenstand/treetracker-query-api/commit/4601cceb5a320ee0c02795dcb4f0b876a57c713e))
- order filtered wallets by name and grower id ([bf1a980](https://github.com/Greenstand/treetracker-query-api/commit/bf1a98082ba1762132b67bb09873f5595f28e973))

# [1.64.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.63.1...v1.64.0) (2023-03-26)

### Features

- filter growers by number of captures ([334c406](https://github.com/Greenstand/treetracker-query-api/commit/334c40690b91af049b56ce81fc660bb91a99601e))
- fix merge errors ([ae2bb9e](https://github.com/Greenstand/treetracker-query-api/commit/ae2bb9e48b5cc335c8d4bcad904339d34744ae7a))

## [1.63.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.63.0...v1.63.1) (2023-03-20)

### Bug Fixes

- revert pages ([874e400](https://github.com/Greenstand/treetracker-query-api/commit/874e4008e03c4eb4d6bc999b420c531b5141e7fa))

# [1.63.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.62.3...v1.63.0) (2023-03-20)

### Bug Fixes

- fixed order by time_created doesnt exist [@v2](https://github.com/v2) ([2854aa3](https://github.com/Greenstand/treetracker-query-api/commit/2854aa3949b5bf2f8c397cf43a968f3afc4d43d9))

### Features

- added v2/trees link for growers ([5a64db8](https://github.com/Greenstand/treetracker-query-api/commit/5a64db86e0183ab11bb2662cb3793c8ebff1486d))

## [1.62.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.62.2...v1.62.3) (2023-03-17)

### Bug Fixes

- [#291](https://github.com/Greenstand/treetracker-query-api/issues/291) tress order by default time_created ([13da656](https://github.com/Greenstand/treetracker-query-api/commit/13da65667ae40c16fef5154dd52f60aea9ff212e))

## [1.62.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.62.1...v1.62.2) (2023-03-16)

### Bug Fixes

- chaged the records limit to 100 ([4069d1e](https://github.com/Greenstand/treetracker-query-api/commit/4069d1e86b0e444896aab041dea20b2e639a9acc))

## [1.62.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.62.0...v1.62.1) (2023-02-14)

### Bug Fixes

- capture/raw-capture queries ([b804082](https://github.com/Greenstand/treetracker-query-api/commit/b804082cb09c53e92d85dbf3217dcf793533d27c))

# [1.62.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.61.0...v1.62.0) (2023-02-09)

### Features

- added links to GET by grower id ([9fa7f69](https://github.com/Greenstand/treetracker-query-api/commit/9fa7f69549a59985495031d229b6545ce861b756))

# [1.61.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.60.0...v1.61.0) (2023-02-07)

### Features

- added get v2/org and v2/org/id ([3a47cd0](https://github.com/Greenstand/treetracker-query-api/commit/3a47cd0acf158680165513d06c74e987b08305c9))
- added links to grower router ([0c09e1d](https://github.com/Greenstand/treetracker-query-api/commit/0c09e1d337f28c87124a065091d8646948df6691))
- added orgv2 router and files ([67d38ee](https://github.com/Greenstand/treetracker-query-api/commit/67d38ee29f1023b7d549cb29b9caa6e7d3590ac0))
- added v2 to the rest of GETs ([1393277](https://github.com/Greenstand/treetracker-query-api/commit/139327719cb08ff75e304a74ceeb140eb603007c))

# [1.60.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.59.0...v1.60.0) (2023-02-02)

### Features

- allow filtering by multiple orgs, tag_id, and allow null or not null queries ([2561b9b](https://github.com/Greenstand/treetracker-query-api/commit/2561b9b1b91dab84b925b41b6e916a171331a33d))
- format incoming queries for validation and to make use of whereNull, whereNotNull arrays ([06b0116](https://github.com/Greenstand/treetracker-query-api/commit/06b0116a32cb2ad2a9cf0e1ccd45cb992b0b351d))

# [1.59.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.58.0...v1.59.0) (2023-01-06)

### Features

- respository and model for bound endpoint ([8b8a216](https://github.com/Greenstand/treetracker-query-api/commit/8b8a2160e85d97bc424b21b976f7e1a69f768282))
- routes for bound endpoint ([318b145](https://github.com/Greenstand/treetracker-query-api/commit/318b1459c860af2e0433222c07dfca690e648ea8))
- type for bound endpoint ([84f5c64](https://github.com/Greenstand/treetracker-query-api/commit/84f5c640f4a32478d645dd02f8342d6a25f4a9ee))
- unit test for bound endpoint ([951f751](https://github.com/Greenstand/treetracker-query-api/commit/951f7511fa67db1fef04cdf28a2c76ae357ef218))

# [1.58.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.57.1...v1.58.0) (2022-12-20)

### Features

- add repository unit tests to CI ([90ffd43](https://github.com/Greenstand/treetracker-query-api/commit/90ffd43e1ac74d8382450bf77599db5a9bed6b02))

## [1.57.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.57.0...v1.57.1) (2022-12-06)

### Bug Fixes

- k8s type ([4959772](https://github.com/Greenstand/treetracker-query-api/commit/495977278730d3031de65698cc130bc6424bb06c))

# [1.57.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.56.1...v1.57.0) (2022-12-06)

### Bug Fixes

- type ([5f83912](https://github.com/Greenstand/treetracker-query-api/commit/5f839127f1b97a42d87056656cf76009f0783047))

### Features

- pool max env ([f00763d](https://github.com/Greenstand/treetracker-query-api/commit/f00763dc6c237cefa1bf65f72d05ee16bf912b3c))

## [1.56.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.56.0...v1.56.1) (2022-12-05)

### Bug Fixes

- wallet extra ([7e6354f](https://github.com/Greenstand/treetracker-query-api/commit/7e6354f100f92a8af2f87b3dcbc578386aecfa17))

# [1.56.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.55.1...v1.56.0) (2022-11-16)

### Bug Fixes

- made order_by parameter consistent with the code base ([a10aaeb](https://github.com/Greenstand/treetracker-query-api/commit/a10aaeb5ed254cf5cec97c78ee71b702723c33e0))

### Features

- added order_by for planter endpoint ([61cf970](https://github.com/Greenstand/treetracker-query-api/commit/61cf97055fa329b5e1db11cdbfc8dfa65bb8e3a7))
- restructed some interfaces to support order by in filter options ([89858d7](https://github.com/Greenstand/treetracker-query-api/commit/89858d77b081b880b288b673f4f864faf2ef45fd))

## [1.55.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.55.0...v1.55.1) (2022-11-07)

### Bug Fixes

- wrong sql for species ([0847830](https://github.com/Greenstand/treetracker-query-api/commit/08478308d2c57cfe9b1fa9c4a0eac7d6631ca967))

# [1.55.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.54.0...v1.55.0) (2022-11-07)

### Features

- take planting_ogranzation_id in consideration ([2eb24e1](https://github.com/Greenstand/treetracker-query-api/commit/2eb24e1e8aa57169c827eba080728525ef060244))

# [1.54.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.53.2...v1.54.0) (2022-11-02)

### Features

- tree v2 ([82b5bf1](https://github.com/Greenstand/treetracker-query-api/commit/82b5bf1a1cf54fafaf55ead109e2f51a6a390b8e))
- unit test for tree v2 ([2fd7093](https://github.com/Greenstand/treetracker-query-api/commit/2fd7093d9891003832a61ba5077a3eb74f49ac83))

## [1.53.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.53.1...v1.53.2) (2022-10-26)

### Bug Fixes

- returning duplicates of approved captures ([90a0f8e](https://github.com/Greenstand/treetracker-query-api/commit/90a0f8e8c60246d0e8d657d30f7feff743857a55))

## [1.53.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.53.0...v1.53.1) (2022-10-25)

### Bug Fixes

- correct the continent name ([ce61ac6](https://github.com/Greenstand/treetracker-query-api/commit/ce61ac6481d46d67e1a205f01d6fb57186a7730e))

# [1.53.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.7...v1.53.0) (2022-10-25)

### Features

- new way to get country leader board ([7ee478f](https://github.com/Greenstand/treetracker-query-api/commit/7ee478fae3fbbf67070cf2ddea6fc5be3c52c909))

## [1.52.7](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.6...v1.52.7) (2022-10-24)

### Bug Fixes

- org id return null ([05d0060](https://github.com/Greenstand/treetracker-query-api/commit/05d0060acbfbaa557e302b51fbf24cf8bf215211))

## [1.52.6](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.5...v1.52.6) (2022-10-17)

### Bug Fixes

- get org by mapname ([6e0d96e](https://github.com/Greenstand/treetracker-query-api/commit/6e0d96e3828a6f6778d82631504725b64eedb2f4))

## [1.52.5](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.4...v1.52.5) (2022-10-12)

### Bug Fixes

- wrong id by location ([f6a5731](https://github.com/Greenstand/treetracker-query-api/commit/f6a573147e80e3ce0472fd91d6ddc941c1ee8b13))

## [1.52.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.3...v1.52.4) (2022-10-10)

### Bug Fixes

- trigger deploy ([c6a2636](https://github.com/Greenstand/treetracker-query-api/commit/c6a2636e967a34182197a2d8dd631544f96e47d2))

## [1.52.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.2...v1.52.3) (2022-10-08)

### Bug Fixes

- org number ([0426228](https://github.com/Greenstand/treetracker-query-api/commit/0426228f47c661bbb7991f939d544b6eb166ecdf))

## [1.52.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.1...v1.52.2) (2022-10-04)

### Bug Fixes

- sql syntax ([cda9966](https://github.com/Greenstand/treetracker-query-api/commit/cda99662b24540cc3afffa0b656603c0d6ebcec2))

## [1.52.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.52.0...v1.52.1) (2022-10-04)

### Bug Fixes

- use location view to speed up ([8b4cc83](https://github.com/Greenstand/treetracker-query-api/commit/8b4cc83f3b80e9adcad9fcfa6ec774ba1736cf7c))
- use species view to speed up ([924321b](https://github.com/Greenstand/treetracker-query-api/commit/924321b93e59992c1ca8e3c05ffec3b875d711f8))

# [1.52.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.51.1...v1.52.0) (2022-10-04)

### Features

- use location view to speed up ([2478f36](https://github.com/Greenstand/treetracker-query-api/commit/2478f36fdff94f93fde1423a1588033205349062))

## [1.51.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.51.0...v1.51.1) (2022-10-02)

### Bug Fixes

- log ([1c17b42](https://github.com/Greenstand/treetracker-query-api/commit/1c17b421248cbe910b36af1b8b377757b06d1353))

# [1.51.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.50.2...v1.51.0) (2022-10-02)

### Bug Fixes

- lock file ([45d1a7b](https://github.com/Greenstand/treetracker-query-api/commit/45d1a7bdddce3ed899e43a35832557652a32a66f))

### Features

- log time ([b42a6f5](https://github.com/Greenstand/treetracker-query-api/commit/b42a6f5a6f5894f6a36538c02b33b1b34aa506e4))

## [1.50.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.50.1...v1.50.2) (2022-10-02)

### Bug Fixes

- log ([65fc007](https://github.com/Greenstand/treetracker-query-api/commit/65fc0071bccc0a00313cf00346094924c18c9db0))

## [1.50.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.50.0...v1.50.1) (2022-10-02)

### Bug Fixes

- Added entity to tree ref ([69adb47](https://github.com/Greenstand/treetracker-query-api/commit/69adb473aa27010caf999a7a363557e802472b7c))

# [1.50.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.49.2...v1.50.0) (2022-10-01)

### Features

- add filter by wallet for trees ([d0b4e9d](https://github.com/Greenstand/treetracker-query-api/commit/d0b4e9d10b4b1aed01155bcd7330d78f55a1b7a9))

## [1.49.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.49.1...v1.49.2) (2022-10-01)

### Bug Fixes

- query to remove duplicate records ([61c5a14](https://github.com/Greenstand/treetracker-query-api/commit/61c5a14e247d6cc6a09a44ed80631f598ca1d755))

## [1.49.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.49.0...v1.49.1) (2022-09-28)

### Bug Fixes

- trigger CI ([8b3caad](https://github.com/Greenstand/treetracker-query-api/commit/8b3caad835cd8e97f0bc3235c5e7d7270de6b968))

# [1.49.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.48.3...v1.49.0) (2022-09-24)

### Bug Fixes

- Added country & species info for trees?org ([00fd94c](https://github.com/Greenstand/treetracker-query-api/commit/00fd94cf84a32f47bfb708575ed65d98aed73401)), closes [#208](https://github.com/Greenstand/treetracker-query-api/issues/208)

### Features

- make sql query for getting country leaderboard stats fast ([fc9ff44](https://github.com/Greenstand/treetracker-query-api/commit/fc9ff44fb9e01358087b5d5cbbc5f9e97999f4f0))

## [1.48.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.48.2...v1.48.3) (2022-09-22)

### Bug Fixes

- change config refid to string ([768c1c0](https://github.com/Greenstand/treetracker-query-api/commit/768c1c01ea920e97281e8416485ad6c27d561f0b))
- handle 0 length array ([de6d247](https://github.com/Greenstand/treetracker-query-api/commit/de6d2475d21d63fb5b102d7c1ca124952796d6bf))

## [1.48.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.48.1...v1.48.2) (2022-09-22)

### Bug Fixes

- change config refid to string ([0a93362](https://github.com/Greenstand/treetracker-query-api/commit/0a93362ce36dc03bd40c45d731460ef4c0f98128))

## [1.48.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.48.0...v1.48.1) (2022-09-22)

### Bug Fixes

- nan in patch ([5d79b98](https://github.com/Greenstand/treetracker-query-api/commit/5d79b98595342e649aeb82ebc5950f969d97ee12))

# [1.48.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.47.1...v1.48.0) (2022-09-22)

### Features

- can patch planter list ([b37a5cc](https://github.com/Greenstand/treetracker-query-api/commit/b37a5cc50a2aef520874d0a0a20f0d3c3d37d12c))
- can patch planter single ([a92d31f](https://github.com/Greenstand/treetracker-query-api/commit/a92d31f573ae3df12ac6825967df5517ff970b5d))

## [1.47.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.47.0...v1.47.1) (2022-09-22)

### Bug Fixes

- fixes total value of GET /planters ([8d69fe8](https://github.com/Greenstand/treetracker-query-api/commit/8d69fe8381f525762f7e69ce14197d88e5fca242)), closes [#183](https://github.com/Greenstand/treetracker-query-api/issues/183)

# [1.47.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.46.0...v1.47.0) (2022-09-20)

### Features

- add country_id and country_name to trees/featured [#166](https://github.com/Greenstand/treetracker-query-api/issues/166) ([02ca801](https://github.com/Greenstand/treetracker-query-api/commit/02ca8019fad103647b3dcb1182f20b7698a9a563))

# [1.46.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.45.1...v1.46.0) (2022-09-15)

### Features

- increase timeout ([0ece423](https://github.com/Greenstand/treetracker-query-api/commit/0ece4239c5685d45d6ba9878ca579fcfa5b33a39))

## [1.45.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.45.0...v1.45.1) (2022-09-09)

### Bug Fixes

- trigger ([927643e](https://github.com/Greenstand/treetracker-query-api/commit/927643ea37c3eb8211f67b7d5ac37c3a179ff164))

# [1.45.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.44.0...v1.45.0) (2022-09-03)

### Features

- add featured wallet ([0cbdad9](https://github.com/Greenstand/treetracker-query-api/commit/0cbdad9ecdd6c2458bf26bcfae7e132c07bcbeb5))

# [1.44.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.43.0...v1.44.0) (2022-08-31)

### Features

- get organization by map name ([6016138](https://github.com/Greenstand/treetracker-query-api/commit/6016138a6fafb0bff905875ca86344b62dc41cef))

# [1.43.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.42.0...v1.43.0) (2022-08-30)

### Features

- add created_at field at GET /planters/{id} and GET /planters endpoints ([2808df0](https://github.com/Greenstand/treetracker-query-api/commit/2808df0058836e1c327b774fa97b556802d6687f))

# [1.42.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.41.0...v1.42.0) (2022-08-26)

### Features

- add country_id and country_name to /trees/featured [#166](https://github.com/Greenstand/treetracker-query-api/issues/166) ([41c0db0](https://github.com/Greenstand/treetracker-query-api/commit/41c0db0f77bb19375be248d3b39c6a43c509cc32))
- Added source_wallet_logo_url in /transactions ([b926fa7](https://github.com/Greenstand/treetracker-query-api/commit/b926fa7f71f769faf4f311a35f33ddb577aa6347)), closes [#161](https://github.com/Greenstand/treetracker-query-api/issues/161)

# [1.41.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.40.0...v1.41.0) (2022-08-25)

### Features

- get token by id return 404 for invalid id ([6fc4cb2](https://github.com/Greenstand/treetracker-query-api/commit/6fc4cb201ffcfba74363a1fdd25ce8bc3ab61ec0))

# [1.40.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.39.0...v1.40.0) (2022-08-24)

### Features

- add env variable to turn caching on and off, change cache max age to a week ([19c1561](https://github.com/Greenstand/treetracker-query-api/commit/19c15614699ec15414c9295e995fca03296b5d6f))
- express-lru cache for countries/leaderboard ([522d9a0](https://github.com/Greenstand/treetracker-query-api/commit/522d9a00808b0323376b19d43f3fb116ae700ff8))

# [1.39.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.38.0...v1.39.0) (2022-08-22)

### Features

- Added GET /wallets route ([f959393](https://github.com/Greenstand/treetracker-query-api/commit/f95939366ccdebe1fb196ccd78e9dfc1fc70f7af))

# [1.38.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.37.0...v1.38.0) (2022-08-19)

### Features

- get species need to return description ([658e201](https://github.com/Greenstand/treetracker-query-api/commit/658e201a9f91fbdc518d7001ed21d54f2c85d68b))

# [1.37.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.36.0...v1.37.0) (2022-08-19)

### Features

- added species_name for get featured tree ([f8e73a6](https://github.com/Greenstand/treetracker-query-api/commit/f8e73a66400eca56c1da8ead84c8bf71e4585492))

# [1.36.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.35.0...v1.36.0) (2022-08-16)

### Bug Fixes

- use region name to merge tables instead of region ID ([ab04709](https://github.com/Greenstand/treetracker-query-api/commit/ab04709e56113a967fc8c3bd5f7bea3348bad2d6))

### Features

- add filter by continent ([16b721e](https://github.com/Greenstand/treetracker-query-api/commit/16b721ed026f81ff0b53fa3541de9788ee9356b5))

# [1.35.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.34.0...v1.35.0) (2022-08-15)

### Features

- add continent to response [#141](https://github.com/Greenstand/treetracker-query-api/issues/141) ([e35f5ab](https://github.com/Greenstand/treetracker-query-api/commit/e35f5abb8dabab1eadd3e2ee6d231cc0d5ae011c))

# [1.34.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.33.0...v1.34.0) (2022-08-12)

### Features

- implemented Get /trees?planter_id=1&order_by=created_at&desc=true ([56ed8b1](https://github.com/Greenstand/treetracker-query-api/commit/56ed8b1b9c082cf1ce6bce93718e8ab7572adc4d))

# [1.33.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.32.0...v1.33.0) (2022-08-04)

### Features

- org featured api ([038ea38](https://github.com/Greenstand/treetracker-query-api/commit/038ea38781870f60b4794f538c00569c56d88b6d))
- planter featured ([a764c0a](https://github.com/Greenstand/treetracker-query-api/commit/a764c0a6d5b17a9960b70d9e866a40f78179b7c6))

# [1.32.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.31.0...v1.32.0) (2022-08-04)

### Features

- use config table to get featured tree ([ebfdbf5](https://github.com/Greenstand/treetracker-query-api/commit/ebfdbf5dad5986321401c87bd4decd1be9c6918e))

# [1.31.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.30.0...v1.31.0) (2022-07-22)

### Features

- add /grower-accounts queries ([36283f8](https://github.com/Greenstand/treetracker-query-api/commit/36283f89fbbc04e8040ce1a775d60be3cc65f33c))
- add files to start making grower-account query ([b340dc4](https://github.com/Greenstand/treetracker-query-api/commit/b340dc4fd5b5415254e00f2795a4e1e08db1cfb6))
- add route to get the count of raw-captures w/ or w/o filter & fix tag type ([9ca1c18](https://github.com/Greenstand/treetracker-query-api/commit/9ca1c186c159fc2bfed732e14480ebbebafc0f9e))
- add selfies query and update other grower queries ([f1d4c63](https://github.com/Greenstand/treetracker-query-api/commit/f1d4c630819c271620d5fa064154a9ffb5257ace))
- work on grower_account query (need data to test) ([8f84a5c](https://github.com/Greenstand/treetracker-query-api/commit/8f84a5c2ac1d19a30cec91898d2265cec94b6a41))

# [1.30.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.29.0...v1.30.0) (2022-07-05)

### Bug Fixes

- changed url structure ([af5850f](https://github.com/Greenstand/treetracker-query-api/commit/af5850f54fc8d79b624a11712d03db9c03799faf))

### Features

- added endpoint for getting total no of token/trees per continent for a gived wallet id ([6c74951](https://github.com/Greenstand/treetracker-query-api/commit/6c749515d3ff3261ba877aef615b19c951c3df15))

# [1.29.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.28.0...v1.29.0) (2022-07-04)

### Features

- extended token endpoint to return basic tree info ([5a64edd](https://github.com/Greenstand/treetracker-query-api/commit/5a64edd48e83bc9f7d33129e9a6e4cc941ee9e6c))

# [1.28.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.27.0...v1.28.0) (2022-07-02)

### Bug Fixes

- adjust limit to allow for capture exports ([ae3535c](https://github.com/Greenstand/treetracker-query-api/commit/ae3535caed8c621c4bd74d519c72f9d15d2b27c6))
- query for getting raw-capture by id ([c0239ba](https://github.com/Greenstand/treetracker-query-api/commit/c0239bac8e20e9627707e0622281174b7c53e2f0))

### Features

- add route for raw-captures to allow filter by capture_tag ([77f9ccd](https://github.com/Greenstand/treetracker-query-api/commit/77f9ccd2d71b3251cd835533ab47e022f86cc47f))
- add route to get the count of captures w/ or w/o filter ([9bc12cc](https://github.com/Greenstand/treetracker-query-api/commit/9bc12cc35cbf235fc549c4bf80de553099ca99f9))
- add sorting back and update capture query with alt joins ([97307ab](https://github.com/Greenstand/treetracker-query-api/commit/97307ab06a8f6f55d3c713984a9206d4460ce663))

# [1.27.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.26.0...v1.27.0) (2022-06-28)

### Bug Fixes

- adjust response data to match api conventions ([76b3492](https://github.com/Greenstand/treetracker-query-api/commit/76b3492591d3d06e2de84ba35d49bcb49c8c67ca))

### Features

- add database scripts ([deb8da1](https://github.com/Greenstand/treetracker-query-api/commit/deb8da1ba17bcdd19fae171b2d7b1811acbb9edc))
- add filering captures by id, organization_id, tokenized, and reference_id ([e21e8b6](https://github.com/Greenstand/treetracker-query-api/commit/e21e8b6de956ac2e826f91f5f437928f9ed38ab9))
- add getCount() to get total results, reduce device info returned ([50d689a](https://github.com/Greenstand/treetracker-query-api/commit/50d689acc4246d0ccc6c13ebdc4b94aadaf21fd9))
- add tags array to /v2/captures/:id query ([63e3163](https://github.com/Greenstand/treetracker-query-api/commit/63e31631d428fbf56b56c2dc52be0dcf984d8118))
- update captures queries ([0145bbc](https://github.com/Greenstand/treetracker-query-api/commit/0145bbc780da78130f4dc1147c929984fbc59b11))
- update yaml with /v2/captures updates ([1f9f90f](https://github.com/Greenstand/treetracker-query-api/commit/1f9f90f7452f5e2e57dcda8cc8d8eb7001531337))

# [1.26.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.25.0...v1.26.0) (2022-06-27)

### Features

- added filter by wallet_id for species endpoint ([97bbec8](https://github.com/Greenstand/treetracker-query-api/commit/97bbec8c05612567aaeba5ab6535c29fa0632e6e))

# [1.25.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.24.1...v1.25.0) (2022-06-17)

### Bug Fixes

- update test file as per review ([30c6a7c](https://github.com/Greenstand/treetracker-query-api/commit/30c6a7c494852187eff537a8d2263bc4bb293bb1))

### Features

- get-token-list-by-filter,-support-pagination ([d7f573f](https://github.com/Greenstand/treetracker-query-api/commit/d7f573fea2ae899aa86cec32ef676fbd9395e8f8))

## [1.24.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.24.0...v1.24.1) (2022-06-14)

### Bug Fixes

- can send wallet name as a query param to the get walletByIdOrName endpoint ([3d88d29](https://github.com/Greenstand/treetracker-query-api/commit/3d88d297a5fcb9c2412a6db760ab79a4a3c480c0))

# [1.24.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.23.0...v1.24.0) (2022-06-09)

### Features

- extend the BaseRepository to support getByFilter method with offset argument ([fe70b44](https://github.com/Greenstand/treetracker-query-api/commit/fe70b445dda7b540354e79cf5ac0d272620f030f))

# [1.23.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.22.0...v1.23.0) (2022-06-08)

### Bug Fixes

- countries are now consistent with continent ([17ab4ad](https://github.com/Greenstand/treetracker-query-api/commit/17ab4ad70101483538b2f417e691ce9cc85ac386))

### Features

- endpoint planters/id now return continent and country name ([4002efb](https://github.com/Greenstand/treetracker-query-api/commit/4002efbca0893398458c322717d50812922f5786))

# [1.22.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.21.0...v1.22.0) (2022-06-02)

### Features

- endpoint get/tree/ now returns organization_id and organization_name ([4670031](https://github.com/Greenstand/treetracker-query-api/commit/4670031dd4f4ba645128433efdb5bd5c96a23508)), closes [#105](https://github.com/Greenstand/treetracker-query-api/issues/105)

# [1.21.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.20.0...v1.21.0) (2022-05-30)

### Features

- endpoint get/tree/id now returns species and country info ([c46676f](https://github.com/Greenstand/treetracker-query-api/commit/c46676f625c5bc14881f875c4240c71a097d2a6d)), closes [#104](https://github.com/Greenstand/treetracker-query-api/issues/104)

# [1.20.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.19.0...v1.20.0) (2022-05-28)

### Bug Fixes

- added test for the endpoint and updated api yaml file ([1e763f4](https://github.com/Greenstand/treetracker-query-api/commit/1e763f4a1ac53174e9194a351e36086918cccebc))
- added test for the endpoint and updated api yaml file ([55f580a](https://github.com/Greenstand/treetracker-query-api/commit/55f580aa7f8b61ec9fff7c5777f0ecd75425b191))
- rolled back package.json,changelog.md to the previous stable verified commit ([72d85a2](https://github.com/Greenstand/treetracker-query-api/commit/72d85a23fc99ecfef880472162630dc23d04371d))

### Features

- added support tag query parameter for the endpoint /trees? ([0321507](https://github.com/Greenstand/treetracker-query-api/commit/03215076dbb1e8d6b671c9f15dc5e301b3ced1b2)), closes [#52](https://github.com/Greenstand/treetracker-query-api/issues/52)

# [1.19.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.18.3...v1.19.0) (2022-05-24)

### Features

- implement denormalized API for GET /v2/captures/id ([75d1771](https://github.com/Greenstand/treetracker-query-api/commit/75d1771bffbc51a1947e2df1eb0d1d988da47da7))

## [1.18.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.18.2...v1.18.3) (2022-05-24)

### Bug Fixes

- deploy test ([9073481](https://github.com/Greenstand/treetracker-query-api/commit/9073481a02a94043358db9a4fdd69ace34866b21))

## [1.18.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.18.1...v1.18.2) (2022-05-24)

### Bug Fixes

- deploy test ([d491d27](https://github.com/Greenstand/treetracker-query-api/commit/d491d27b7d0b5370146995f4b93011989856c7ef))

## [1.18.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.18.0...v1.18.1) (2022-05-24)

### Bug Fixes

- deploy test ([f07f4d8](https://github.com/Greenstand/treetracker-query-api/commit/f07f4d8fec6e522cfb1b4fd95f44a832d1f942d5))

# [1.18.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.17.0...v1.18.0) (2022-05-24)

### Features

- deploy test ([a6feace](https://github.com/Greenstand/treetracker-query-api/commit/a6feace86cdc60593c8810c6afe1c06a4eff663f))

# [1.17.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.16.0...v1.17.0) (2022-05-24)

### Features

- deploy test ([89460aa](https://github.com/Greenstand/treetracker-query-api/commit/89460aa92fc5103079cd720ccc53a5e0b6eae9e0))

# [1.16.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.15.0...v1.16.0) (2022-05-24)

### Features

- deploy test ([cee08a6](https://github.com/Greenstand/treetracker-query-api/commit/cee08a6975672e8c64d7d8d8e237ef0298ecfa6d))

# [1.15.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.14.1...v1.15.0) (2022-05-03)

### Features

- implement GET/planters/featured ([7bd6492](https://github.com/Greenstand/treetracker-query-api/commit/7bd6492277f79be06f85314ae6dea701d7eed3a4))

## [1.14.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.14.0...v1.14.1) (2022-04-27)

### Bug Fixes

- update planter repository to return the right planter objects as per request's organization_id ([63769e7](https://github.com/Greenstand/treetracker-query-api/commit/63769e70b2761378be578e53a709b555f2f460aa))

# [1.14.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.13.0...v1.14.0) (2022-04-20)

### Features

- update trees route to support planted date range filter ([ec72fd2](https://github.com/Greenstand/treetracker-query-api/commit/ec72fd2cdfdf4fdf417dba0413052de220784087))

# [1.13.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.12.0...v1.13.0) (2022-04-05)

### Bug Fixes

- add more data points to make test specific ([e73dd06](https://github.com/Greenstand/treetracker-query-api/commit/e73dd06daab3a4ecbc30731ff980965608dec105))

### Features

- implement v2 for get /countries/leaderboard ([1af14ae](https://github.com/Greenstand/treetracker-query-api/commit/1af14ae95c1df37e8d0f6331f24d49d42e24bbac))

# [1.12.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.11.0...v1.12.0) (2022-03-26)

### Features

- deploy to test ([0791c49](https://github.com/Greenstand/treetracker-query-api/commit/0791c49040ac3bd3f427dffe999e18ae8254963f))

# [1.11.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.10.0...v1.11.0) (2022-03-18)

### Features

- implement countries/v2 and countries/v2/[id] ([2067e6f](https://github.com/Greenstand/treetracker-query-api/commit/2067e6f64d3839fd1db835c7c24749e7b2c8314a))

# [1.10.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.9.0...v1.10.0) (2022-03-07)

### Bug Fixes

- replace filter interface with typescript partial interface ([b5f4bdc](https://github.com/Greenstand/treetracker-query-api/commit/b5f4bdc9abea522021d677e50d241cec6edffbe3))

### Features

- transactions router with resolver ([e4d361a](https://github.com/Greenstand/treetracker-query-api/commit/e4d361a6c1f33892db774ee702837198d5001dc3))

# [1.9.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.8.0...v1.9.0) (2022-02-24)

### Features

- add planter name api endpoint ([a901ba7](https://github.com/Greenstand/treetracker-query-api/commit/a901ba791257a8b33fda70ab69ab59981bceb39e))

# [1.8.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.21...v1.8.0) (2022-02-22)

### Bug Fixes

- fix the path tokens ([f10b415](https://github.com/Greenstand/treetracker-query-api/commit/f10b4158a76344580cfcfe8f8b4b8b6107bfc991))
- rename tokens.ts to Tokens.ts ([6741bac](https://github.com/Greenstand/treetracker-query-api/commit/6741bac6564907d4e80dda58788f8912a373a70a))

### Features

- add model tokens ([a533643](https://github.com/Greenstand/treetracker-query-api/commit/a53364394b74e79990f35a6e4999a79458ab6bb7))
- add route token by id ([dd73c73](https://github.com/Greenstand/treetracker-query-api/commit/dd73c7323a7dfa923f2dd0c891b74ad90bd4c64d))
- add tokens interface ([932ec46](https://github.com/Greenstand/treetracker-query-api/commit/932ec465fa6c065d4612bcb8f24cc04221d68905))
- add tokens router ([26eb257](https://github.com/Greenstand/treetracker-query-api/commit/26eb2571047e7c4eae7e0d3a5fd6ef54cdec59cb))
- add TokensRepository ([4ce03e6](https://github.com/Greenstand/treetracker-query-api/commit/4ce03e61b49ffcf230283025c3482a97ae7ae533))
- add updated_at / claim ([7bd8c52](https://github.com/Greenstand/treetracker-query-api/commit/7bd8c5248ef64e693db3ce717d054f329c584917))
- add wallet.token ([62a79f7](https://github.com/Greenstand/treetracker-query-api/commit/62a79f7a6bb0f62748542734ebaadb7802f50359))
- export the router ([80c2fe9](https://github.com/Greenstand/treetracker-query-api/commit/80c2fe9f8dd80111e69bc3410728e4d082290184))

### Reverts

- Revert "fix: update server/routers/tokensRouter.ts" ([aa4f5d3](https://github.com/Greenstand/treetracker-query-api/commit/aa4f5d3f8ffe79ca06777d3ff7f7e788d6c9904a))

## [1.7.21](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.20...v1.7.21) (2022-02-16)

### Bug Fixes

- deploy test ([443763d](https://github.com/Greenstand/treetracker-query-api/commit/443763d89da7aaca78694685971556f9f6159c8d))

## [1.7.20](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.19...v1.7.20) (2022-02-07)

### Bug Fixes

- get featured trees uses correct column name ([c2d9484](https://github.com/Greenstand/treetracker-query-api/commit/c2d9484c5f7d433cb567662e88fa81d456bfd572))

## [1.7.19](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.18...v1.7.19) (2022-02-05)

### Bug Fixes

- issue 77 ([8e1645c](https://github.com/Greenstand/treetracker-query-api/commit/8e1645c58efff4b8158bcb182ddafa4ab4b29c26))

## [1.7.18](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.17...v1.7.18) (2022-02-05)

### Bug Fixes

- deploy test ([8b71c24](https://github.com/Greenstand/treetracker-query-api/commit/8b71c246a64a730acd7fd1ed8c37de1dde508ee7))

## [1.7.17](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.16...v1.7.17) (2022-02-05)

### Bug Fixes

- deploy test ([0684bc8](https://github.com/Greenstand/treetracker-query-api/commit/0684bc8654c34eb3ab08e88364dada1e9e943c8b))

## [1.7.16](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.15...v1.7.16) (2022-02-05)

### Bug Fixes

- deploy test ([43c8f5f](https://github.com/Greenstand/treetracker-query-api/commit/43c8f5f55c1a67629110035b17d8cd51e8f9c63a))

## [1.7.15](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.14...v1.7.15) (2022-02-05)

### Bug Fixes

- deploy test ([cd9933a](https://github.com/Greenstand/treetracker-query-api/commit/cd9933a1d227d6b68b9a7cc649cffc70bd75e60d))

## [1.7.14](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.13...v1.7.14) (2022-02-05)

### Bug Fixes

- add new types ([6288df5](https://github.com/Greenstand/treetracker-query-api/commit/6288df51f2e1a7d991564c4373bbaf56df395fb9))

## [1.7.13](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.12...v1.7.13) (2022-02-04)

### Bug Fixes

- deploy test ([838ca40](https://github.com/Greenstand/treetracker-query-api/commit/838ca40d7c4bdaf49d87668151f987a10a57e739))

## [1.7.12](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.11...v1.7.12) (2022-02-04)

### Bug Fixes

- deploy test ([756d09c](https://github.com/Greenstand/treetracker-query-api/commit/756d09c0e7a18aba314b3790ab679a40ae51d346))

## [1.7.11](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.10...v1.7.11) (2022-02-04)

### Bug Fixes

- deploy test ([a05d25a](https://github.com/Greenstand/treetracker-query-api/commit/a05d25a0cae11e9c47ffe5acc694477d2dddefbb))

## [1.7.10](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.9...v1.7.10) (2022-02-04)

### Bug Fixes

- deploy test ([34217f7](https://github.com/Greenstand/treetracker-query-api/commit/34217f79dc21b7891aa1cfcf74be6580af8afd3c))

## [1.7.9](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.8...v1.7.9) (2022-02-04)

### Bug Fixes

- deploy test ([fa2aab2](https://github.com/Greenstand/treetracker-query-api/commit/fa2aab206bbc9355c42e962891324cc36261930f))

## [1.7.8](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.7...v1.7.8) (2022-02-04)

### Bug Fixes

- deploy test ([9cd2dcd](https://github.com/Greenstand/treetracker-query-api/commit/9cd2dcdb8f9dff45dfbf5d5616c683b275b5efc2))

## [1.7.7](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.6...v1.7.7) (2022-02-04)

### Bug Fixes

- deploy test ([2457230](https://github.com/Greenstand/treetracker-query-api/commit/2457230656a798266412e74f0359dfe17bd0c76f))

## [1.7.6](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.5...v1.7.6) (2022-02-04)

### Bug Fixes

- deploy test ([002a0bc](https://github.com/Greenstand/treetracker-query-api/commit/002a0bcf15f6d08f7cba68f4c0210217c0deec3d))

## [1.7.5](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.4...v1.7.5) (2022-02-04)

### Bug Fixes

- deploy test ([b9c7f4d](https://github.com/Greenstand/treetracker-query-api/commit/b9c7f4d6051b93df51fed2ea2a3bad860d115955))

## [1.7.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.3...v1.7.4) (2022-02-04)

### Bug Fixes

- deploy test ([e86080a](https://github.com/Greenstand/treetracker-query-api/commit/e86080a0f81ff8911bdda125a6e2d7115ef5fbcd))

## [1.7.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.2...v1.7.3) (2022-02-04)

### Bug Fixes

- deploy test ([6ce22e9](https://github.com/Greenstand/treetracker-query-api/commit/6ce22e998882df45f9d8c954a52d8f3996506ae3))

## [1.7.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.1...v1.7.2) (2022-02-04)

### Bug Fixes

- deploy test ([67d449e](https://github.com/Greenstand/treetracker-query-api/commit/67d449eb3b9d6f4838d6aed0f8a3575f230bdd86))

## [1.7.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.7.0...v1.7.1) (2022-02-03)

### Bug Fixes

- build error caused by package.json import in app ([beaad04](https://github.com/Greenstand/treetracker-query-api/commit/beaad0428694a2b8c889ef2e490600aa46b47797))

# [1.7.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.6.0...v1.7.0) (2022-02-01)

### Features

- add default order by created_at desc ([69b5e66](https://github.com/Greenstand/treetracker-query-api/commit/69b5e66d12ecb9caab6840dba4fa81546f7aa896))

# [1.6.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.5.2...v1.6.0) (2022-01-30)

### Bug Fixes

- add eslint-disable-next-line ([7aab7a0](https://github.com/Greenstand/treetracker-query-api/commit/7aab7a022ce1c2f704760cb550e4a6700fe474a0))
- change getbyidorname to getwalletbyidorname ([bc79d3c](https://github.com/Greenstand/treetracker-query-api/commit/bc79d3cc435400aa702133e1dc0b46356ccbfbd6))
- change getbyinorname to getwalletbyidname ([c77bdc4](https://github.com/Greenstand/treetracker-query-api/commit/c77bdc4d9836f9751e644701423956214e9ed580))

### Features

- add .history ([bfc78c4](https://github.com/Greenstand/treetracker-query-api/commit/bfc78c4aa505058d83184e7f4dee7e683f4f789e))
- add getbyidorname ([2d6b75c](https://github.com/Greenstand/treetracker-query-api/commit/2d6b75c3b772e045c9d656f97a64fb433fc2e5c4))
- add walletrouter ([5558fe2](https://github.com/Greenstand/treetracker-query-api/commit/5558fe25d897f0d955a8d4cc73566fd11caca11a))
- add wallets ([694f5dc](https://github.com/Greenstand/treetracker-query-api/commit/694f5dcfd79d1004704bab550e35d9cd6c24d5ab))
- add wallets ([09ab42c](https://github.com/Greenstand/treetracker-query-api/commit/09ab42c2b51847231917f92f51bb61604b51dd43))
- add wallets repository ([59f6cc5](https://github.com/Greenstand/treetracker-query-api/commit/59f6cc5e7d2cd9ed3a633137438594c202918f3b))
- add wallets router ([a0edd7f](https://github.com/Greenstand/treetracker-query-api/commit/a0edd7f4c0d3eb04c1ec831d0c0607ea45fa154f))
- add wallets' interface ([5b284d3](https://github.com/Greenstand/treetracker-query-api/commit/5b284d3576d5e774cf26518f942aecc80a8dd6b9))
- change id to walletidorname ([3808c84](https://github.com/Greenstand/treetracker-query-api/commit/3808c841fcbbf45d2b5e62f566052fe4ead9e645))
- create model wallets ([eeff066](https://github.com/Greenstand/treetracker-query-api/commit/eeff0660d7285dc7af5739ae40a9a86f26da0846))
- get wallet by id or name ([0041a49](https://github.com/Greenstand/treetracker-query-api/commit/0041a49a919f6867db3f32b3cea7e82925f8e850))

## [1.5.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.5.1...v1.5.2) (2022-01-28)

### Bug Fixes

- countries should return a list ([79ebc61](https://github.com/Greenstand/treetracker-query-api/commit/79ebc61be986672ea5df72d3fbc25ab6d2fe17c2))
- return 404 when countries not found ([4f1cecb](https://github.com/Greenstand/treetracker-query-api/commit/4f1cecbc2c47544447761700c04b3bb033c16ab1))

## [1.5.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.5.0...v1.5.1) (2022-01-28)

### Bug Fixes

- 404 error returned for unknown trees and countries ([c40f0e2](https://github.com/Greenstand/treetracker-query-api/commit/c40f0e2200989d6f971b922865473e1959a5c2bf))
- updated eslint config and renamed req and next params of error handler ([9723abc](https://github.com/Greenstand/treetracker-query-api/commit/9723abc0b8719c578418095051f0c0957a488a6d))

# [1.5.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.4.1...v1.5.0) (2022-01-26)

### Bug Fixes

- remove escape characters ([064b871](https://github.com/Greenstand/treetracker-query-api/commit/064b8717f7a1b15be1d3e07620f4638849d93534))
- resolve a second conflict with main branch ([0371df4](https://github.com/Greenstand/treetracker-query-api/commit/0371df4fa16dfdb9b50dc563aede930aa13b67fe))
- resolve conflict with main branch ([d692815](https://github.com/Greenstand/treetracker-query-api/commit/d692815086db45c184a3baf195a292c208989784))
- update test with complete sql sentence & add a test without orderBy argument ([15377c1](https://github.com/Greenstand/treetracker-query-api/commit/15377c1a9d97b4ddcc7e519bd6e084f05eb0529d))

### Features

- add orderBy functionality to BaseRepository ([05bc1d3](https://github.com/Greenstand/treetracker-query-api/commit/05bc1d389ef85a67103039a7883778f77d289849))

## [1.4.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.4.0...v1.4.1) (2022-01-17)

### Bug Fixes

- org return links ([c12f754](https://github.com/Greenstand/treetracker-query-api/commit/c12f7542c3448d44f645bbc3fd3c9603b9f0a2b6))
- turn the response value into an array object ([db5bb23](https://github.com/Greenstand/treetracker-query-api/commit/db5bb234149caaed6652634cee59371ca6df5965))

# [1.4.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.3.0...v1.4.0) (2022-01-17)

### Bug Fixes

- parseCentroid.js ([3a053b6](https://github.com/Greenstand/treetracker-query-api/commit/3a053b69b7e6b1b15a34f3ce8269a4c48f448e64))
- planter return specis link ([50ef353](https://github.com/Greenstand/treetracker-query-api/commit/50ef353bda6f37f8c861d0e5c342bc85c021f375))
- species return species list ([5d28620](https://github.com/Greenstand/treetracker-query-api/commit/5d28620206aec70f3c441a5c3c0681832ce9e1f4))

### Features

- country centroid and so on ([5402145](https://github.com/Greenstand/treetracker-query-api/commit/5402145ab7ad7dd0a21264a32ad3ca600a050e7f))
- planter retun links ([1800a9b](https://github.com/Greenstand/treetracker-query-api/commit/1800a9b3fc79286df89ffba2145b3ad254e4c54f))

# [1.3.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.2.3...v1.3.0) (2022-01-15)

### Features

- added github actions to run tests for new PR ([f3b53cb](https://github.com/Greenstand/treetracker-query-api/commit/f3b53cb2f5bba0d0802d79bedf8e5f93fa87bb4d))

## [1.2.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.2.2...v1.2.3) (2022-01-13)

### Bug Fixes

- resolve npm test issue ([32db813](https://github.com/Greenstand/treetracker-query-api/commit/32db813bbb40db72d94393ef48d18618783fcd14))

## [1.2.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.2.1...v1.2.2) (2022-01-12)

### Bug Fixes

- wrong path ([1554c9c](https://github.com/Greenstand/treetracker-query-api/commit/1554c9c0f578f314ce42803d07b6b1a2f4a161ed))

## [1.2.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.2.0...v1.2.1) (2022-01-12)

### Bug Fixes

- wrong path ([4d12b0b](https://github.com/Greenstand/treetracker-query-api/commit/4d12b0bad778cfb3cdbdda25dcaefdff26bfe31f))

# [1.2.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.1.0...v1.2.0) (2022-01-12)

### Features

- org api ([5fe89d9](https://github.com/Greenstand/treetracker-query-api/commit/5fe89d9cc944006ad9ea45fe4526350c9fd618d8))
- planter api ([b12b2e0](https://github.com/Greenstand/treetracker-query-api/commit/b12b2e0242b9c18d8ae497d51374b9080e9fe845))
- species api ([cbde41a](https://github.com/Greenstand/treetracker-query-api/commit/cbde41ac97a450689bb392ec87a73f451105e5e4))

# [1.1.0](https://github.com/Greenstand/treetracker-query-api/compare/v1.0.4...v1.1.0) (2022-01-12)

### Features

- featured tree api ([0c7a2c5](https://github.com/Greenstand/treetracker-query-api/commit/0c7a2c58e4a023b3d412b70d7cc41dc2b89f6ff6))

## [1.0.4](https://github.com/Greenstand/treetracker-query-api/compare/v1.0.3...v1.0.4) (2022-01-08)

### Bug Fixes

- deploy test ([8712eb9](https://github.com/Greenstand/treetracker-query-api/commit/8712eb9c3495ae65cf37a65139a9e70eec78475a))

## [1.0.3](https://github.com/Greenstand/treetracker-query-api/compare/v1.0.2...v1.0.3) (2022-01-08)

### Bug Fixes

- cmd to run docker ([11aa1f0](https://github.com/Greenstand/treetracker-query-api/commit/11aa1f07fec95d5b8e70e3f2a9135ef14772ed5d))

## [1.0.2](https://github.com/Greenstand/treetracker-query-api/compare/v1.0.1...v1.0.2) (2022-01-08)

### Bug Fixes

- test cmd ([12923bc](https://github.com/Greenstand/treetracker-query-api/commit/12923bce3385a011449389753c1887a4abf06843))

## [1.0.1](https://github.com/Greenstand/treetracker-query-api/compare/v1.0.0...v1.0.1) (2022-01-08)

### Bug Fixes

- correct docker cmd to start ([6f2df81](https://github.com/Greenstand/treetracker-query-api/commit/6f2df81b5f59befd0f27c61b4949e78c8fc82029))

# 1.0.0 (2022-01-08)

### Bug Fixes

- filter bug ([1e9a189](https://github.com/Greenstand/treetracker-query-api/commit/1e9a1890fdd5ad237730d5d8f913d58ea97e2fd8))
- wrong setting ([473e0b8](https://github.com/Greenstand/treetracker-query-api/commit/473e0b8702cdc5bd1fd64547c9d7e61c79c7cb0b))

### Features

- api leader board ([4f4c8d8](https://github.com/Greenstand/treetracker-query-api/commit/4f4c8d856c90588acbac9a1d9bb815fbdb12f6d8))
- deploy setting ([3410e99](https://github.com/Greenstand/treetracker-query-api/commit/3410e99ed3fc86e8f0c908310e64969f9f02a279))
- mock server ([89ac725](https://github.com/Greenstand/treetracker-query-api/commit/89ac725dcd4a5b71e9b741fe000f50e0834fb1f3))
- remove service layer ([b79b38f](https://github.com/Greenstand/treetracker-query-api/commit/b79b38fe53e314b82e05492421099f4547be6a1d))
- support tress filter by org ([c58d647](https://github.com/Greenstand/treetracker-query-api/commit/c58d64729e7ee01087854e738063b769df2433dc))
- trees api ([c4dd49c](https://github.com/Greenstand/treetracker-query-api/commit/c4dd49c824e41b8a7423e6fca4ab889424eeb2ed))
- trees get by planter id ([2d9f4e3](https://github.com/Greenstand/treetracker-query-api/commit/2d9f4e343d9ae4cec6bd45039742cf638a3cf195))
- trees get by planter id ([32117ae](https://github.com/Greenstand/treetracker-query-api/commit/32117ae011f6c0009420cb13529a5a07d55298d4))
