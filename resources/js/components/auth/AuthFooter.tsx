import Icon from '../Icon';

export default function AuthFooter() {
    return (
        <div className="auth-form-mobile-footer mt-5 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                <Icon name="shield" size={13} />
                <span>Secure Access</span>
                <span className="text-orange-200">•</span>
                <span>FAMS</span>
            </div>

            <p className="text-center text-[10px] text-gray-400">
                © {new Date().getFullYear()} Faculty Asset Management System
            </p>
        </div>
    );
}
