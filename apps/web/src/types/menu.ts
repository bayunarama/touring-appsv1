export interface IPrivilege {
  label: string;
  value: string;
  description: string;
  type: 'administrator';
}

export interface IMenu {
  id: string;
  idParent: string;
  display: string;
  name: string;
  path: string;
  show: boolean;
  search: boolean;
  enabled: boolean;
  group: 'data' | 'system' | 'organization' | 'workspace' | 'application';
  type: 'menu';
  icon: string;
  seo: { title: string; description: string };
  additional: {
    container: 'full' | 'boxed' | 'fluid';
    iconType: 'phosphor' | 'svg-code';
    iconStyle: 'regular' | 'fill';
    iconStyleActive: 'regular' | 'fill';
    mainPage: boolean;
    redirectToEnabled: boolean;
    redirectTo: string;
  };
  privileges: IPrivilege[] | null;
}
