(function ($) {
    "use strict";

    // Keeps the active testimonial inside the visible frame even if the
    // carousel library computes a wrong offset (RTL direction edge cases).
    function keepCarouselInView(selector) {
        $(selector).each(function () {
            var $carousel = $(this);
            var owl = $carousel.data("owlCarousel");
            var $outer = $carousel.find(".owl-stage-outer").first();
            var $stage = $carousel.find(".owl-stage").first();
            var $active = $carousel.find(".owl-item.active").first();

            if (!owl || !$outer.length || !$stage.length || !$active.length) {
                return;
            }

            var outerRect = $outer[0].getBoundingClientRect();
            var activeRect = $active[0].getBoundingClientRect();

            if (activeRect.width < 1 || activeRect.height < 1) {
                return;
            }

            var tolerance = 2;

            if (activeRect.left >= outerRect.left - tolerance
                && activeRect.right <= outerRect.right + tolerance) {
                return;
            }

            var currentX = 0;
            var matrix = window.getComputedStyle($stage[0]).transform;

            if (matrix && matrix !== "none") {
                var parts = matrix.match(/matrix(3d)?\(([^)]+)\)/);

                if (parts) {
                    var values = parts[2].split(",").map(parseFloat);
                    currentX = parts[1] ? values[12] : values[4];
                }
            }

            if (isNaN(currentX)) {
                currentX = 0;
            }

            var dx = owl.settings.rtl
                ? outerRect.right - activeRect.right
                : outerRect.left - activeRect.left;

            $stage.css({
                transition: "none",
                transform: "translate3d(" + (currentX + dx) + "px, 0px, 0px)"
            });

            // The instant transform above bypasses Owl's own transition, so
            // finish it manually. Otherwise `state.inMotion` stays true and
            // the autoplay plugin refuses to advance the carousel.
            if (typeof owl.transitionEnd === "function") {
                owl.transitionEnd();
            }

            window.setTimeout(function () {
                $stage.css("transition", "");
            }, 0);
        });
    }

    function keepOffersInView() {
        keepCarouselInView(".offer-sliders");
    }

    function keepGalleryInView() {
        keepCarouselInView(".gallery-sliders");
    }

    $(document).ready(function($){
        
        // Testimonials: a small RTL slider that always opens on the first
        // (newest) review and leaves a peek of the next card visible.
        (function () {
            var $slider = $(".testimonial-sliders");

            if (!$slider.length || $slider.children().length < 2) {
                return;
            }

            $slider.wrap('<div class="testimonial-viewport"></div>');

            var $viewport = $slider.parent();
            var $cards = $slider.children(".single-testimonial-slider");
            var total = $cards.length;
            var index = 0;
            var timer = null;
            var $dots = $('<div class="testimonial-dots"></div>');
            var dotMarkup = "";

            for (var d = 0; d < total; d++) {
                dotMarkup += '<button type="button" class="testimonial-dot'
                    + (d === 0 ? " is-active" : "")
                    + '" aria-label="عرض الرأي ' + (d + 1) + '"></button>';
            }

            $dots.html(dotMarkup);
            $viewport.append($dots);
            var $dotItems = $dots.children();

            function render() {
                var width = $cards.first().outerWidth();
                var gap = parseFloat($slider.css("column-gap")) || 0;
                var offset = index * (width + gap);

                // RTL: shift the track right so the following card slides in
                // from the left and takes the full-card position on the right.
                $slider.css("transform", "translate3d(" + offset + "px, 0, 0)");
                $dotItems.removeClass("is-active").eq(index).addClass("is-active");
            }

            function goTo(next) {
                index = (next + total) % total;
                render();
            }

            function play() {
                window.clearInterval(timer);
                timer = window.setInterval(function () {
                    goTo(index + 1);
                }, 6000);
            }

            $viewport.on("mouseenter", function () {
                window.clearInterval(timer);
            });

            $viewport.on("mouseleave", play);

            $dotItems.on("click", function () {
                goTo($dotItems.index(this));
                play();
            });

            $(window).on("resize.testimonials", render);

            render();

            // Wait for the full page (images included) before auto-advancing so
            // the newest review is the first one visitors actually see.
            if (document.readyState === "complete") {
                play();
            } else {
                $(window).on("load.testimonials", play);
            }
        })();

        // offer sliders — only when more than one active offer exists
        $(".offer-sliders.owl-carousel").owlCarousel({
            items: 1,
            loop: true,
            autoplay: true,
            autoplayTimeout: 6000,
            autoplayHoverPause: true,
            rtl: true,
            dots: true,
            nav: false,
            smartSpeed: 700,
            onInitialized: keepOffersInView,
            onRefreshed: keepOffersInView,
            onResized: keepOffersInView,
            onTranslated: keepOffersInView
        });

        window.setTimeout(keepOffersInView, 300);
        window.setInterval(keepOffersInView, 2000);
        $(window).on("resize", function () {
            window.setTimeout(keepOffersInView, 250);
        });

        // homepage slider
        $(".homepage-slider").owlCarousel({
            items: 1,
            loop: true,
            autoplay: true,
            autoplayTimeout: 4000,
            autoplayHoverPause: true,
            smartSpeed: 600,
            nav: true,
            dots: false,
            navText: ['<i class="fas fa-angle-left"></i>', '<i class="fas fa-angle-right"></i>'],
            responsive:{
                0:{
                    items:1,
                    nav:false,
                    loop:true
                },
                600:{
                    items:1,
                    nav:true,
                    loop:true
                },
                1000:{
                    items:1,
                    nav:true,
                    loop:true
                }
            }
        });

        // logo carousel
        $(".logo-carousel-inner").owlCarousel({
            items: 4,
            loop: true,
            autoplay: true,
            margin: 30,
            responsive:{
                0:{
                    items:1,
                    nav:false
                },
                600:{
                    items:3,
                    nav:false
                },
                1000:{
                    items:4,
                    nav:false,
                    loop:true
                }
            }
        });

        // gallery carousel — used only when the gallery has more than six images
        $(".gallery-sliders.owl-carousel").owlCarousel({
            items: 3,
            loop: true,
            autoplay: true,
            autoplayTimeout: 5500,
            autoplayHoverPause: true,
            rtl: true,
            nav: true,
            dots: true,
            margin: 14,
            smartSpeed: 650,
            navText: ['<i class="fas fa-angle-right"></i>', '<i class="fas fa-angle-left"></i>'],
            onInitialized: keepGalleryInView,
            onRefreshed: keepGalleryInView,
            onResized: keepGalleryInView,
            onTranslated: keepGalleryInView,
            responsive:{
                0:{
                    items:1,
                    margin:10
                },
                576:{
                    items:2,
                    margin:12
                },
                992:{
                    items:4,
                    margin:14
                },
                1200:{
                    items:4,
                    margin:14
                }
            }
        });

        window.setTimeout(keepGalleryInView, 300);
        $(window).on("resize", function () {
            window.setTimeout(keepGalleryInView, 250);
        });

        // make the gallery arrows and dots keyboard-accessible
        $(".gallery-sliders .owl-prev").attr({ role: "button", tabindex: 0, "aria-label": "الصور السابقة" });
        $(".gallery-sliders .owl-next").attr({ role: "button", tabindex: 0, "aria-label": "الصور التالية" });
        $(".gallery-sliders .owl-dot").attr({ role: "button", tabindex: 0, "aria-label": "عرض مجموعة الصور" });
        $(".gallery-sliders").on("keydown", ".owl-prev, .owl-next, .owl-dot", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                $(this).trigger("click");
            }
        });

        // count down
        if($('.time-countdown').length){  
            $('.time-countdown').each(function() {
            var $this = $(this), finalDate = $(this).data('countdown');
            $this.countdown(finalDate, function(event) {
                var $this = $(this).html(event.strftime('' + '<div class="counter-column"><div class="inner"><span class="count">%D</span>Days</div></div> ' + '<div class="counter-column"><div class="inner"><span class="count">%H</span>Hours</div></div>  ' + '<div class="counter-column"><div class="inner"><span class="count">%M</span>Mins</div></div>  ' + '<div class="counter-column"><div class="inner"><span class="count">%S</span>Secs</div></div>'));
            });
         });
        }

        // projects filters isotop
        $(".product-filters li").on('click', function () {
            
            $(".product-filters li").removeClass("active");
            $(this).addClass("active");

            var selector = $(this).attr('data-filter');

            $(".product-lists").isotope({
                filter: selector,
            });
            
        });
        
        // isotop inner
        $(".product-lists").isotope();

        // magnific popup
        $('.popup-youtube').magnificPopup({
            disableOn: 700,
            type: 'iframe',
            mainClass: 'mfp-fade',
            removalDelay: 160,
            preloader: false,
            fixedContentPos: false
        });

        // light box
        $('.image-popup-vertical-fit').magnificPopup({
            type: 'image',
            closeOnContentClick: true,
            mainClass: 'mfp-img-mobile',
            image: {
                verticalFit: true
            }
        });

        // homepage slides animations
        $(".homepage-slider").on("translate.owl.carousel", function(){
            $(".hero-text-tablecell .subtitle").removeClass("animated fadeInUp").css({'opacity': '0'});
            $(".hero-text-tablecell h1").removeClass("animated fadeInUp").css({'opacity': '0', 'animation-delay' : '0.3s'});
            $(".hero-btns").removeClass("animated fadeInUp").css({'opacity': '0', 'animation-delay' : '0.5s'});
        });

        $(".homepage-slider").on("translated.owl.carousel", function(){
            $(".hero-text-tablecell .subtitle").addClass("animated fadeInUp").css({'opacity': '0'});
            $(".hero-text-tablecell h1").addClass("animated fadeInUp").css({'opacity': '0', 'animation-delay' : '0.3s'});
            $(".hero-btns").addClass("animated fadeInUp").css({'opacity': '0', 'animation-delay' : '0.5s'});
        });

       

        // stikcy js
        $("#sticker").sticky({
            topSpacing: 0
        });
        
         // search form
        $(".search-bar-icon").on("click", function(event){
            event.preventDefault();
            $(".search-area").addClass("search-active");
        });

        $(".close-btn").on("click", function() {
            $(".search-area").removeClass("search-active");
        });
    
    });


    // إخفاء شاشة التحميل فور جاهزية الصفحة بدل انتظار تحميل كل الأصول والصور
    jQuery(function(){
        window.setTimeout(function(){ jQuery(".loader").fadeOut(600); }, 300);
    });


}(jQuery));