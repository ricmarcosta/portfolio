import { ProfileMetadata } from '../models/portfolio.model';

/**
 * Informações públicas compartilhadas entre todos os idiomas.
 * Por privacidade, endereço residencial completo e telefone pessoal
 * não devem ser adicionados neste arquivo.
 */
export const PROFILE_METADATA: ProfileMetadata = {
  fullName: 'Ricardo Baena da Costa',
  shortName: 'Ricardo Costa',
  initials: 'RC',
  photoUrl: 'assets/images/profile.jpg',
  email: 'ricardobaena@live.com',
  social: {
    linkedin: 'https://www.linkedin.com/in/RicardoABCosta',
    instagram: 'https://www.instagram.com/ricardo_baena_1',
    // Opcional: adicione a URL do seu perfil do GitHub quando desejar exibi-lo
    github: '',
  },
  cvPdfPaths: {
    pt: 'assets/cv/cv-pt.pdf',
    en: 'assets/cv/cv-en.pdf',
    fr: 'assets/cv/cv-fr.pdf',
  },
};
