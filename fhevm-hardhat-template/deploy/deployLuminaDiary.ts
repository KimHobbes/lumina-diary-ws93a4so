import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  // Deploy LuminaDiary contract with FHEVM support
  const deployedLuminaDiary = await deploy("LuminaDiary", {
    from: deployer,
    log: true,
  });

  console.log(`LuminaDiary contract deployed at: `, deployedLuminaDiary.address);
};
export default func;
func.id = "deploy_luminaDiary"; // id required to prevent reexecution
func.tags = ["LuminaDiary"];



