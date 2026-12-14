// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "About",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-publications",
          title: "Publications",
          description: "Research on AI safety, AI for safety, multimodal security, and image protection.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-lab",
          title: "Lab",
          description: "Hidden Signal, an interactive image steganography experiment by Leyi Sheng. Explore the bits of a sunset and make a hidden postcard.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/lab/";
          },
        },{id: "nav-world",
          title: "World",
          description: "Fly across Leyi Sheng’s Sky Isle with an astronaut cat. Discover research, code and experiments among the clouds.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/world/";
          },
        },{id: "nav-cv",
          title: "CV",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{
    id: "nav-projects",
    title: "Projects",
    section: "Navigation",
    handler: () => { window.location.href = "/#projects"; },
  },{
      id: "project-dreamer-agent",
      title: "Dreamer Agent",
      section: "Projects",
      handler: () => { window.location.href = "https://github.com/LeyiSheng/dreamer-agent"; },
    },{
      id: "project-tiktok-link-scraper",
      title: "TikTok Link Scraper",
      section: "Projects",
      handler: () => { window.location.href = "https://github.com/LeyiSheng/tiktok_link_scraper"; },
    },{
        id: "paper-ip-bench",
        title: "IP-Bench: Benchmark for Image Protection Methods in Image-to-Video Generation Scenarios",
        section: "Publications",
        handler: () => { window.location.href = "/publication/2026-04-03-IPBench.html"; },
      },{
        id: "paper-pixjail",
        title: "PixJail: Self-Evolving Paper-to-Pipeline Reproduction for Text-to-Image Jailbreak Evaluation",
        section: "Publications",
        handler: () => { window.location.href = "/publication/2026-06-23-PixJail.html"; },
      },{
        id: "paper-stego-battlefield",
        title: "Stego Battlefield: Evaluating Image Steganography Attacks and Steganalysis Defenses",
        section: "Publications",
        handler: () => { window.location.href = "/publication/2026-05-04-Stego.html"; },
      },{
        id: 'social-cv',
        title: 'CV',
        section: 'Socials',
        handler: () => {
          window.open("/assets/pdf/Leyi_Sheng_CV.pdf", "_blank");
        },
      },{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%6C%73%68%65%6E%67%38%34%37@%63%6F%6E%6E%65%63%74.%68%6B%75%73%74-%67%7A.%65%64%75.%63%6E", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/LeyiSheng", "_blank");
        },
      },{
        id: 'social-orcid',
        title: 'ORCID',
        section: 'Socials',
        handler: () => {
          window.open("https://orcid.org/0009-0006-1695-0168", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=a650CIwAAAAJ", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
