import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedLuminaDiary = await deploy("LuminaDiary", {
    from: deployer,
    log: true,
  });

  console.log(`LuminaDiary contract: `, deployedLuminaDiary.address);
};
export default func;
func.id = "deploy_luminaDiary"; // id required to prevent reexecution
func.tags = ["LuminaDiary"];



