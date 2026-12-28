import icon from '../../assets/icon.svg?no-inline';
import { UpdateButton } from '@/features/updates/components';
import { APP_VERSION } from './constants';
import type { SidebarProps } from './types';
import './sidebar.css';

export function Sidebar({ children }: SidebarProps) {
  return (
    <div className="sidebar">
      <p className="sidebar-name">
        <img src={icon} alt="" />
        backini
      </p>
      {children}
      <div className="sidebar-version">
        <UpdateButton />
        <p>{APP_VERSION}</p>
      </div>
    </div>
  );
}
