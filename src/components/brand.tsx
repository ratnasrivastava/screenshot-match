import { Link } from '@tanstack/react-router';
import { ScanLine } from 'lucide-react';
export function Brand() { return <Link to="/" className="brand"><span className="brand-mark"><ScanLine aria-hidden="true" /></span><span>Resume-To-Interview<span className="brand-second">Coach</span></span></Link>; }
