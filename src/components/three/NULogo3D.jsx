import BrandLogo from "../BrandLogo.jsx";
import ThreeStage from "./ThreeStage.jsx";

export default function NULogo3D() {
  return (
    <ThreeStage mode="logo" label="Three-dimensional original NU monogram">
      <div className="three-logo-fallback"><BrandLogo iconOnly /></div>
    </ThreeStage>
  );
}
