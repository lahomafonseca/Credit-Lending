import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedCreditLending = await deploy("CreditLending", {
    from: deployer,
    log: true,
  });

  console.log(`CreditLending contract: `, deployedCreditLending.address);
};
export default func;
func.id = "deploy_creditLending"; // id required to prevent reexecution
func.tags = ["CreditLending"];

