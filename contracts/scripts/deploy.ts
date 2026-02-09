import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with:", deployer.address);

  // Deploy StudyProof
  const StudyProof = await ethers.getContractFactory("StudyProof");
  const studyProof = await StudyProof.deploy();
  await studyProof.waitForDeployment();
  const studyProofAddress = await studyProof.getAddress();
  console.log("StudyProof deployed to:", studyProofAddress);

  // Deploy StudyBadgeSBT
  const StudyBadgeSBT = await ethers.getContractFactory("StudyBadgeSBT");
  const studyBadgeSBT = await StudyBadgeSBT.deploy();
  await studyBadgeSBT.waitForDeployment();
  const sbtAddress = await studyBadgeSBT.getAddress();
  console.log("StudyBadgeSBT deployed to:", sbtAddress);

  console.log("\n=== Deployment Complete ===");
  console.log(`STUDY_PROOF_CONTRACT_ADDRESS=${studyProofAddress}`);
  console.log(`STUDY_BADGE_SBT_CONTRACT_ADDRESS=${sbtAddress}`);
  console.log("\nUpdate these addresses in src/utils/constants.ts");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
