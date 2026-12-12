$(document).ready(function () {
  // The projects section lives on the homepage.
  if (document.getElementById("projects")) {
    const updateNavigation = () => {
      const projects = window.location.hash === "#projects";
      $("#about-nav")
        .attr("aria-current", projects ? null : "page")
        .parent()
        .toggleClass("active", !projects);
      $("#projects-nav")
        .attr("aria-current", projects ? "location" : null)
        .parent()
        .toggleClass("active", projects);
    };
    updateNavigation();
    window.addEventListener("hashchange", updateNavigation);
    $("#navbarNav a.nav-link").on("click", function () {
      $("#navbarNav.show").collapse("hide");
    });
  }

  // Keep only one disclosure open per publication.
  $(".links .abstract, .links .award, .links .bibtex").on("click", function () {
    const panel = ["abstract", "award", "bibtex"].find((name) => this.classList.contains(name));
    const links = $(this).parent();
    const target = links.siblings("." + panel + ".hidden");
    const open = !target.hasClass("open");
    links.siblings(".hidden.open").removeClass("open");
    links.children("[aria-expanded]").attr("aria-expanded", "false");
    target.toggleClass("open", open);
    $(this).attr("aria-expanded", String(open));
  });
  $("a").removeClass("waves-effect waves-light");

  // bootstrap-toc
  if ($("#toc-sidebar").length) {
    // remove related publications years from the TOC
    $(".publications h2").each(function () {
      $(this).attr("data-toc-skip", "");
    });
    var navSelector = "#toc-sidebar";
    var $myNav = $(navSelector);
    Toc.init($myNav);
    $("body").scrollspy({
      target: navSelector,
      offset: 100,
    });
  }

  // add css to jupyter notebooks
  const cssLink = document.createElement("link");
  cssLink.href = "../css/jupyter.css";
  cssLink.rel = "stylesheet";
  cssLink.type = "text/css";

  let jupyterTheme = determineComputedTheme();

  $(".jupyter-notebook-iframe-container iframe").each(function () {
    $(this).contents().find("head").append(cssLink);

    if (jupyterTheme == "dark") {
      $(this).bind("load", function () {
        $(this).contents().find("body").attr({
          "data-jp-theme-light": "false",
          "data-jp-theme-name": "JupyterLab Dark",
        });
      });
    }
  });

  // trigger popovers
  $('[data-toggle="popover"]').popover({
    trigger: "hover",
  });
});
