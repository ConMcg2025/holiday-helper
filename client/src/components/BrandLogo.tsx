
import businessEsbjergLogo from "../assets/logos/belong-logo.png";

type BrandLogoProps = {
    className?: string;
};

function BrandLogo({ className = "" }: BrandLogoProps) {
    return (
        <img
            src={businessEsbjergLogo}
            alt="Business Esbjerg"
            className={`business-esbjerg-logo ${className}`}
        />
    );
}

export default BrandLogo;
