# StudyProof

위치 기반 학습 증명 dApp — 카공(카페 공부) 유저를 위한 블록체인 학습 기록 서비스

## 개요

StudyProof는 실제 학습 장소(카페, 도서관)에서의 학습 시간을 GPS로 검증하고, 이더리움 Sepolia 테스트넷에 해시로 기록하여 위변조 불가능한 학습 증명을 만드는 React Native dApp입니다.

### 핵심 플로우

1. **체크인** — GPS로 학습 장소 자동 감지 → 체크인
2. **학습 타이머** — 백그라운드 위치 추적과 함께 학습 시간 측정
3. **Off-chain 검증** — GPS 데이터 품질, 스푸핑 방지, 시간 검증
4. **On-chain 기록** — 검증된 세션 해시를 Sepolia 테스트넷에 기록
5. **SBT 배지** — 100h/500h/1000h 마일스톤 달성 시 Soulbound Token 민팅

## 기술 스택

| 카테고리 | 기술 |
|---|---|
| 프레임워크 | React Native + Expo (SDK 54, TypeScript) |
| 라우팅 | Expo Router (파일 기반) |
| 상태 관리 | Zustand (persist) |
| UI | React Native Paper (Material Design 3) |
| 위치 | expo-location + expo-task-manager |
| 백엔드 | Firebase (Auth, Firestore, Functions) |
| 블록체인 | Ethereum Sepolia (Solidity, Hardhat) |
| 해시 | expo-crypto (SHA-256) |

## 프로젝트 구조

```
studyStamp/
├── app/                    # Expo Router 스크린
│   ├── (auth)/             # 온보딩, 로그인
│   ├── (tabs)/             # 홈, 타이머, 대시보드, 프로필
│   └── _layout.tsx         # 루트 레이아웃 (Paper + Auth guard)
├── src/
│   ├── components/         # 재사용 컴포넌트
│   ├── config/             # Firebase, Web3, 테마 설정
│   ├── hooks/              # useLocation, useTimer, useSession, useBlockchain
│   ├── services/           # Firebase, Location, Blockchain 서비스
│   ├── stores/             # Zustand 스토어 (auth, session, location, wallet)
│   ├── types/              # TypeScript 타입 정의
│   └── utils/              # 포맷터, 해시, 상수
├── contracts/              # Solidity 스마트 컨트랙트 (Hardhat)
│   ├── StudyProof.sol      # 세션 해시 기록
│   └── StudyBadgeSBT.sol   # Soulbound Token 배지
└── firebase/               # Cloud Functions, Firestore Rules
```

## 시작하기

### 사전 요구사항

- Node.js 20+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator 또는 Android Emulator (또는 Expo Go 앱)

### 설치

```bash
# 의존성 설치
npm install

# 개발 서버 시작
npx expo start
```

### Firebase 설정 (선택)

1. [Firebase Console](https://console.firebase.google.com)에서 프로젝트 생성
2. `src/config/firebase.ts`에 설정값 입력
3. Google/Apple 로그인 활성화

### 스마트 컨트랙트 배포 (Sepolia)

```bash
cd contracts
npm install

# .env 파일 생성
echo "SEPOLIA_RPC_URL=https://rpc.sepolia.org" > .env
echo "DEPLOYER_PRIVATE_KEY=your_private_key" >> .env

# 배포
npm run deploy:sepolia
```

배포 후 출력된 컨트랙트 주소를 `src/utils/constants.ts`에 입력하세요.

### Sepolia 테스트넷 ETH 받기

- [Google Cloud Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia)
- [Alchemy Faucet](https://sepoliafaucet.com)
- [Infura Faucet](https://www.infura.io/faucet/sepolia)

## GPS 스푸핑 방어

| 레이어 | 방법 |
|---|---|
| L1 | expo-location `mocked` 플래그 감지 |
| L2 | 연속 좌표 간 속도 이상 감지 (> 30km/h) |
| L3 | GPS 정확도 급변 감지 (편차 > 100m) |
| L4 | 세션 중 최소 GPS 샘플 수 검증 |

## 스마트 컨트랙트

### StudyProof.sol
- `recordSession(bytes32 hash, uint256 duration)` — 세션 해시 기록
- `StudySessionRecorded` 이벤트 발행
- 사용자별 누적 학습시간 추적

### StudyBadgeSBT.sol (ERC-721 Soulbound)
- `mintBadge(address, BadgeType, totalHours)` — 배지 민팅
- **전송 불가** (Soulbound: `_update` 오버라이드)
- 100h, 500h, 1000h 마일스톤

## MVP 제한사항

- 블록체인 트랜잭션은 현재 시뮬레이션 (wagmi/viem 통합 전)
- Firebase Auth는 게스트 모드 (Google/Apple 로그인 설정 필요)
- 학습 장소는 시드 데이터 (Firestore 연동 후 실제 데이터)
- Sepolia 테스트넷 전용 (메인넷 배포 미지원)

## 라이선스

MIT
