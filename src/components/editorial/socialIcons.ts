// Icon paths for the social links in ./content.ts.
import { mdiGithub, mdiGitlab, mdiLinkedin, mdiNpm } from "@mdi/js";

import type { SocialLabel } from "./content";

// Simple Icons' Medium mark; @mdi/js has none.
const mdiMedium =
    "M2.846 6.887c.03-.295-.083-.586-.303-.784l-2.24-2.7v-.403H7.26l5.378 11.795 4.728-11.795H24v.403l-1.917 1.837c-.165.126-.247.333-.213.538v13.498c-.034.204.048.411.213.538l1.871 1.837v.403h-9.412v-.403l1.939-1.882c.19-.19.19-.246.19-.538V8.69l-5.389 13.688h-.728L4.278 8.69v9.174c-.052.386.076.774.347 1.052l2.521 3.058v.404H0v-.404l2.521-3.058c.27-.279.39-.668.325-1.052V6.887z";

export const socialIcons: Record<SocialLabel, string> = {
    GitHub: mdiGithub,
    LinkedIn: mdiLinkedin,
    npm: mdiNpm,
    GitLab: mdiGitlab,
    Medium: mdiMedium,
};
