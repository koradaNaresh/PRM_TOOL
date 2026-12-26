import { DemoAccount } from './auth-provider';

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { id: 'usr-admin-01', name: 'Jordan Davis', email: 'admin@prm.demo', username: 'admin@prm.demo', password: 'PRMAdmin!2026', organization: 'PRM Operations', role: 'ROLE_ADMIN', persona: 'Platform administrator' },
  { id: 'usr-supplier-01', name: 'Alex Morgan', email: 'supplier@prm.demo', username: 'supplier@prm.demo', password: 'PRMSupplier!2026', organization: 'Northstar Robotics', role: 'ROLE_SUPPLIER', persona: 'Marketplace supplier' },
  { id: 'usr-buyer-01', name: 'Taylor Kim', email: 'buyer@prm.demo', username: 'buyer@prm.demo', password: 'PRMBuyer!2026', organization: 'Apex Manufacturing', role: 'ROLE_BUYER', persona: 'OEM / commercial buyer', buyerSegment: 'B2B' },
  { id: 'usr-b2c-buyer-01', name: 'Casey Rivera', email: 'consumer@prm.demo', username: 'consumer@prm.demo', password: 'PRMConsumer!2026', organization: 'Independent Buyer', role: 'ROLE_BUYER', persona: 'B2C buyer', buyerSegment: 'B2C' },
  { id: 'usr-engineer-01', name: 'Mia Chen', email: 'engineer@prm.demo', username: 'engineer@prm.demo', password: 'PRMEngineer!2026', organization: 'Vertex Design Studio', role: 'ROLE_ENGINEER', persona: 'Design engineer / maker', buyerSegment: 'B2C' }
];
