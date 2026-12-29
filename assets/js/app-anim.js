(function($){ 
    window.__lazyTooltipsManaged = true;
    $(document).ready(function(){
        // 侧栏菜单初始状态设置
        if(theme.minNav != '1')trigger_resizable(true);
        // 主题状态
        switch_mode(); 
        // 搜索模块
        intoSearch();
        // 粘性页脚
        stickFooter();
        // 网址块提示（按需懒加载绑定，避免首屏批量初始化数百个 Popper 实例）
        if (isPC()) {
            $(document).on('mouseenter focusin', '[data-toggle="tooltip"]', function() {
                var $el = $(this);
                if ($el.data('bs.tooltip')) return;
                $el.tooltip({ trigger: 'hover' }).tooltip('show');
            });
        } else {
            $(document).on('mouseenter focusin', '.qr-img[data-toggle="tooltip"]', function() {
                var $el = $(this);
                if ($el.data('bs.tooltip')) return;
                $el.tooltip({ trigger: 'hover' }).tooltip('show');
            });
        }
        // 初始化tab滑块
        intoSlider();
        // 初始化theiaStickySidebar（如元素与插件均存在）
        if ($.fn.theiaStickySidebar && $('.sidebar').length) {
            $('.sidebar').theiaStickySidebar({
                additionalMarginTop: 90,
                additionalMarginBottom: 20
            });
        }
        // 初始化游客自定义数据
        /*if(theme.isCustomize == '1'){
            intoSites(false);
            intoSites(true);
        }*/
    });
    $(".panel-body.single img").each(function(i) {
        if (!this.parentNode.href) {
            if(theme.lazyload)
                $(this).wrap("<a href='" + $(this).data('src') + "' data-fancybox='fancybox' data-caption='" + this.alt + "'></a>")
            else
                $(this).wrap("<a href='" + this.src + "' data-fancybox='fancybox' data-caption='" + this.alt + "'></a>")
        }
    })
    // Enable/Disable Resizable Event
    var wid = 0;
    $(window).resize(function() {
        clearTimeout(wid);
        wid = setTimeout(go_resize, 200); 
    });
    function go_resize() {
        stickFooter(); 
        //if(theme.minNav != '1'){
            trigger_resizable(false);
        //}
    }
    // count-a数字动画
    $('.count-a').each(function () {
        $(this).prop('Counter', 0).animate({
            Counter: $(this).text()
        }, {
            duration: 1000,
            easing: 'swing',
            step: function (now) {
                $(this).text(Math.ceil(now));
            }
        });
    });
    $(document).on('click', "a[target!='_blank']", function() {
        if( theme.loading=='1' && $(this).attr('href') && $(this).attr('href').indexOf("#") != 0 && $(this).attr('href').indexOf("java") != 0 && !$(this).data('fancybox')  && !$(this).data('commentid') && !$(this).hasClass('nofx') ){
            var load = $('<div id="load-loading"></div>');
            $("body").prepend(load);
            load.animate({opacity:'1'},200,'swing').delay(2000).hide(300,function(){ load.remove() });
        }
    });
    // 点赞
    $(".btn-like").click(function() {
        var t = $(this);
        if(t.data('action') == "post_like"){
            if (t.hasClass('liked')) {
                showAlert(JSON.parse('{"status":3,"msg":"您已经赞过了!"}'));
            } else {
                var icop = t.children('.flex-column');
                t.addClass('liked'); 
                $.ajax({
                    type : 'POST',
                    url : theme.ajaxurl,  
                    data : {
                        action: t.data('action'),
                        post_id: t.data("id"),
                        ticket: t.data("ticket")
                    },
                    success : function( data ){
                        $am = $('<i class="iconfont icon-heart" style="color: #f12345;transform: scale(1) translateY(0);position: absolute;transition: .6s;opacity: 1;"></i>');
                        icop.prepend($am);
                        showAlert(JSON.parse('{"status":1,"msg":"谢谢点赞!"}'));
                        $('.like-count').html(data);
                        $am.addClass('home-like-hide');
                    },
                    error:function(){ 
                        showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
                    }
                });
            }
        }else{
            if (t.hasClass('disabled'))
                return false;
            var _delete = 0;
            var id = t.data("id");
            if (t.hasClass('liked')) {
                _delete = 1;
            }
            t.addClass('disabled'); 
            $.ajax({
                type : 'POST',
                url : theme.ajaxurl,  
                data : {
                    action: t.data("action"),
                    post_id: t.data("id"),
                    post_type: t.data("post_type"),
                    delete: _delete,
                    ticket: t.data("ticket")
                },
                success : function( data ){
                    t.removeClass('disabled'); 
                    if(data.status==1){
                        $('.star-count-'+id).html(data.count);
                        if(_delete==1){
                            t.removeClass('liked'); 
                            t.find('.star-ico').removeClass('icon-collection').addClass('icon-collection-line');
                        }
                        else{
                            t.addClass('liked'); 
                            t.find('.star-ico').removeClass('icon-collection-line').addClass('icon-collection');
                        }
                        ioPopupTips(data.status, data.msg);
                        return false;
                    }
                    ioPopupTips(data.status, data.msg);
                },
                error:function(){ 
                    t.removeClass('disabled'); 
                    ioPopupTips(4, "网络错误 --.");
                }
            });
            
        }
        return false;
    });
    // 卡片点赞
    $(document).on('click', '.home-like', function() {
        if ($(this).hasClass('liked')) {
            showAlert(JSON.parse('{"status":3,"msg":"您已经赞过了!"}'));
        } else {
            var icop = $(this);
            var id = $(this).data("id");
            $(this).addClass('liked'); 
            $.ajax({
                type : 'POST',
                url : theme.ajaxurl,  
                data : {
                    action: "post_like",
                    post_id: id
                },
                success : function( data ){
                    $am = $('<i class="iconfont icon-heart" style="color: #f12345;transform: scale(1) translateY(0);position: absolute;transition: .6s;opacity: 1;"></i>');
                    icop.prepend($am);
                    showAlert(JSON.parse('{"status":1,"msg":"谢谢点赞!"}'));
                    $(".home-like-"+id).html(data);
                    $am.addClass('home-like-hide');
                },
                error:function(){ 
                    showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
                }
            });
        }
        return false;
    });
    //未开启详情页计算访客方法
    $(document).on('click', '.url-card a.is-views[data-id]', function() {
        $.ajax({
            type:"GET",
            url:theme.ajaxurl,
            data:{
                action:'io_postviews',
                postviews_id:$(this).data('id'),
            },
            cache:false,
        });
    });
    // app下载统计
    if (typeof ClipboardJS === 'function' && $('a.down_count').length) {
        var clipboard = new ClipboardJS('a.down_count', {
            text: $(document).on('click','a.down_count', function(e) {
                var mm = $(e.target).data('clipboard-text');  
                $.ajax({
                    type:"POST",
                    url:theme.ajaxurl,
                    data: $(this).data(),
                    success : function( data ){
                        $('.down-count-text').html(data);
                    }
                });
                if( mm ){
                    return mm; 
                }
            })
        });
        clipboard.on("success",function (e) {
            alert("网盘密码已复制，点“确定”进入下载页面。");
        });
    }

    //夜间模式
    $(document).on('click', '.switch-dark-mode', function(event) {
        if (!theme.ajaxurl) {
            return;
        }
        event.preventDefault();
        $.ajax({
            url: theme.ajaxurl,
            type: 'POST',
            dataType: 'html',
            data: {
                mode_toggle: $('body').hasClass('io-black-mode') === true ? 1 : 0,
                action: 'switch_dark_mode',
            },
        })
        .done(function(response) {
            $('body').toggleClass('io-black-mode '+theme.defaultclass);
            switch_mode(); 
            $("#"+ $('.switch-dark-mode').attr('aria-describedby')).remove();
            //$('.switch-dark-mode').removeAttr('aria-describedby');
        })
    });
    function switch_mode(){
        if($('body').hasClass('io-black-mode')){
            if($(".switch-dark-mode").attr("data-original-title"))
                $(".switch-dark-mode").attr("data-original-title","日间模式");
            else
                $(".switch-dark-mode").attr("title","日间模式");
            $(".mode-ico").removeClass("icon-night");
            $(".mode-ico").addClass("icon-light");
        }
        else{
            if($(".switch-dark-mode").attr("data-original-title"))
                $(".switch-dark-mode").attr("data-original-title","夜间模式");
            else
                $(".switch-dark-mode").attr("title","夜间模式");
            $(".mode-ico").removeClass("icon-light");
            $(".mode-ico").addClass("icon-night");
        }
    }
    //返回顶部（rAF 节流 + 状态缓存，避免滚动期高频重排）
    var scrollTicking = false;
    var scrolledPast50 = null;
    $(window).on('scroll', function () {
        if (scrollTicking) return;
        scrollTicking = true;
        var update = function () {
            scrollTicking = false;
            var past = window.scrollY >= 50;
            if (past === scrolledPast50) return;
            scrolledPast50 = past;
            if (past) {
                $('#go-to-up').fadeIn(180);
                $('.big-header-banner').addClass('header-bg');
            } else {
                $('#go-to-up').fadeOut(180);
                $('.big-header-banner').removeClass('header-bg');
            }
        };
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(update);
        else update();
    });
    $('.go-up').click(function () {
        $('body,html').animate({
            scrollTop: 0
        }, 500);
    return false;
    }); 

 
    //滑块菜单
    $('.slider_menu').children("ul").children("li").not(".anchor").hover(function() {
        $(this).addClass("hover"),
        //$('li.anchor').css({
        //    transform: "scale(1.05)",
        //}),
        toTarget($(this).parent(),true,true) 
    }, function() {
        //$('li.anchor').css({
        //    transform: "scale(1)",
        //}),
        $(this).removeClass("hover") 
    });
    $('.slider_menu').mouseleave(function(e) {
        var menu = $(this).children("ul");
        window.setTimeout(function() { 
            toTarget(menu,true,true) 
        }, 50)
    }) ;  
    function intoSlider() {
        $(".slider_menu[sliderTab]").each(function() {
            if(!$(this).hasClass('into')){
                var menu = $(this).children("ul");
                menu.prepend('<li class="anchor" style="position:absolute;width:0;height:28px"></li>');
                var target = menu.find('.active').parent();
                if(0 < target.length){
                    menu.children(".anchor").css({
                        left: target.position().left + target.scrollLeft() + "px",
                        width: target.outerWidth() + "px",
                        height: target.height() + "px",
                        opacity: "1"
                    })
                }
                $(this).addClass('into');
            }
        })
    }
    //粘性页脚
    function stickFooter() {
        $('.main-footer').attr('style', '');
        if($('.main-footer').hasClass('text-xs'))
        {
            var win_height                 = jQuery(window).height(),
                footer_height             = $('.main-footer').outerHeight(true),
                main_content_height         = $('.main-footer').position().top + footer_height ;
            if(win_height > main_content_height - parseInt($('.main-footer').css('marginTop'), 10))
            {
                $('.main-footer').css({
                    marginTop: win_height - main_content_height  
                });
            }
        }
    }
 

    $('#sidebar-switch').on('click',function(){
        $('#sidebar').removeClass('mini-sidebar');
	//221024: 调整左导航展开时,点击图标锚定定位失效
        //$('.sidebar-nav .change-href').attr('href','javascript:;');

    }); 
 
    // Trigger Resizable Function
    var isMin = false,
        isMobileMin = false;
    function trigger_resizable( isNoAnim ) {
        if( (theme.minNav == '1' && !isMin && 767.98<$(window).width() )||(!isMin && 767.98<$(window).width() && $(window).width()<1024) ){
            //$('#mini-button').removeAttr('checked');
            $('#mini-button').prop('checked', false);
            trigger_lsm_mini(isNoAnim);
            isMin = true;
            if(isMobileMin){
                $('#sidebar').addClass('mini-sidebar');
                $('.sidebar-nav .change-href').each(function(){$(this).attr('href',$(this).data('change'))});
                isMobileMin = false;
            }
        }
        else if( ( theme.minNav != '1')&&((isMin && $(window).width()>=1024) || ( isMobileMin && !isMin && $(window).width()>=1024 ) ) ){
            $('#mini-button').prop('checked', true);
            trigger_lsm_mini(isNoAnim);
            isMin = false;
            if(isMobileMin){
                isMobileMin = false;
            }
        }
        else if($(window).width() < 767.98 && $('#sidebar').hasClass('mini-sidebar')){
            $('#sidebar').removeClass('mini-sidebar');
            //221024: 调整左导航展开时,点击图标锚定定位失效
            //$('.sidebar-nav .change-href').attr('href','javascript:;');
            isMobileMin = true;
            isMin = false;
        }
    }
    // sidebar-menu-inner收缩展开
    $('.sidebar-menu-inner a').on('click',function(){//.sidebar-menu-inner a //.has-sub a  

        //console.log('--->>>'+$(this).find('span').text());
        if (!$('.sidebar-nav').hasClass('mini-sidebar')) {//菜单栏没有最小化   
            $(this).parent("li").siblings("li.sidebar-item").children('ul').slideUp(200);
            if ($(this).next().css('display') == "none") { //展开
                //展开未展开
                // $('.sidebar-item').children('ul').slideUp(300);
                $(this).next('ul').slideDown(200);
                $(this).attr('aria-expanded', 'true');
                $(this).parent('li').addClass('sidebar-show').siblings('li').removeClass('sidebar-show').children('a').attr('aria-expanded', 'false');
            }else{ //收缩
                //收缩已展开
                $(this).next('ul').slideUp(200);
                $(this).attr('aria-expanded', 'false');
                //$('.sidebar-item.sidebar-show').removeClass('sidebar-show');
                $(this).parent('li').removeClass('sidebar-show');
            }
        }
    });
    //菜单栏最小化
    $('#mini-button').on('click',function(){
        console.log('start trigger_lsm_mini');
        trigger_lsm_mini(true);

    });
    function trigger_lsm_mini(isNoAnim){
        if (!$('.header-mini-btn input[type="checkbox"]').prop("checked")) {
            $('.sidebar-nav').removeClass('mini-sidebar');
	    //221024: 调整左导航展开时,点击图标锚定定位失效
            //$('.sidebar-nav .change-href').attr('href','javascript:;');
            $('.sidebar-menu ul ul').css("display", "none");
	    console.log('checked=true');
            if(isNoAnim){
		console.log('isNoAnim=true');
                $('.sidebar-nav').removeClass('animate-nav');
                $('.sidebar-nav').width(170);
            }
            else{
		console.log('isNoAnim=false');
                $('.sidebar-nav').addClass('animate-nav');
                $('.sidebar-nav').stop().animate({width: 170},200);
            }
        }else{
            console.log('checked=false');
            $('.sidebar-item.sidebar-show').removeClass('sidebar-show');
            $('.sidebar-menu ul').removeAttr('style');
            $('.sidebar-nav').addClass('mini-sidebar');
            $('.sidebar-nav .change-href').each(function(){$(this).attr('href',$(this).data('change'))});
            if(isNoAnim){
                $('.sidebar-nav').removeClass('animate-nav');
                $('.sidebar-nav').width(60);
            }
            else{
                $('.sidebar-nav').addClass('animate-nav');
                $('.sidebar-nav').stop().animate({width: 60},200);
            }
        }
        //$('.sidebar-nav').css("transition","width .3s");
    }
    //显示2级悬浮菜单
    $(document).on('mouseover','.mini-sidebar .sidebar-menu ul:first>li,.mini-sidebar .flex-bottom ul:first>li',function(){
        var offset = 2;
        if($(this).parents('.flex-bottom').length!=0)
            offset = -3;
        $(".sidebar-popup.second").length == 0 && ($("body").append("<div class='second sidebar-popup sidebar-menu-inner text-sm'><div></div></div>"));
        $(".sidebar-popup.second>div").html($(this).html());
        $(".sidebar-popup.second").show();
        var top = $(this).offset().top - $(window).scrollTop() + offset; 
        var d = $(window).height() - $(".sidebar-popup.second>div").height();
        if(d - top <= 0 ){
            top  = d >= 0 ?  d - 8 : 0;
        }
        $(".sidebar-popup.second").stop().animate({"top":top}, 50);
    });
    //隐藏悬浮菜单面板
    $(document).on('mouseleave','.mini-sidebar .sidebar-menu ul:first, .mini-sidebar .slimScrollBar,.second.sidebar-popup',function(){
        $(".sidebar-popup.second").hide();
    });
    //常驻2级悬浮菜单面板
    $(document).on('mouseover','.mini-sidebar .slimScrollBar,.second.sidebar-popup',function(){
        $(".sidebar-popup.second").show();
    });
 
    $(document).on('click', '.ajax-cm-home .ajax-cm', function(event) {
        event.preventDefault();
        var t = $(this); 
        var id = t.data('id');
        var box = $(t.attr('href')).children('.site-list');
        //console.log(box.children('.url-card').length);
        if( box.children('.url-card').length==0 ){ 
            t.addClass('disabled');
            $.ajax({
                url: theme.ajaxurl,
                type: 'POST', 
                dataType: 'html',
                data : {
                    action: t.data('action'),
                    term_id: id,
                },
                cache: true,
            })
            .done(function(response) { 
                if (response.trim()) { 
                    var url = $(response);
                    box.html(url);
                    if(isPC()) url.find('[data-toggle="tooltip"]').tooltip({ trigger: 'hover' });
                } else { 
                }
                t.removeClass('disabled');
            })
            .fail(function() { 
                t.removeClass('disabled');
            }) 
        }
    });

    //首页tab模式请求内容
    $(document).on('click', '.ajax-list a', function(event) {
        event.preventDefault();
        loadAjax( $(this), $(this).parents('.ajax-list') , '.'+$(this).data('target'));
    });

    $(document).on('click', '.ajax-list-home a', function(event) {
        event.preventDefault();
        loadAjax( $(this), $(this).parents('.ajax-list-home'), '.ajax-'+$(this).parents('.ajax-list-home').data('id') );
    });

    function loadAjax(t,parent,body){
        if( !t.hasClass('active') ){ 
            parent.find('a').removeClass('active');
            t.addClass('active');
            if($(body).children(".ajax-loading").length == 0)
                $(body).append('<div class="ajax-loading text-center rounded" style="position:absolute;display:flex;left:0;width:100%;top:-1rem;bottom:.5rem;background:rgba(125,125,125,.5)"><div class="col align-self-center"><i class="iconfont icon-loading icon-spin icon-2x"></i></div></div>');
            $.ajax({
                url: theme.ajaxurl,
                type: 'POST', 
                dataType: 'html',
                data : t.data(),
                cache: true,
            })
            .done(function(response) { 
                if (response.trim()) { 
                    $(body).html('');
                    $(body).append(response); 
                    //if(theme.lazyload == '1') {
                    //    $(body+" img.lazy").lazyload();
                    //} 
                    var url =  $(body).children('#ajax-cat-url').data('url');
                    if(url)
                        t.parents('.d-flex.flex-fill.flex-tab').children('.btn-move.tab-move').show().attr('href', url);
                    else
                        t.parents('.d-flex.flex-fill.flex-tab').children('.btn-move.tab-move').hide();
                    if(isPC()) $('.ajax-url [data-toggle="tooltip"]').tooltip({ trigger: 'hover' });
                } else { 
                    $('.ajax-loading').remove();
                }
            })
            .fail(function() { 
                $('.ajax-loading').remove();
            }) 
        }
    }
    
    // 自定义模块-----------------
    $(".add-link-form").on("submit", function() {
        var siteName = $(".site-add-name").val()
          , siteUrl = $(".site-add-url").val();
          addSiteList({
            id: +new Date,
            name: siteName,
            url: siteUrl
        });
        this.reset();
        this.querySelector("input").focus();
        $(this).find(".btn-close-fm").click();
    });
    var isEdit = false;
    $('.customize-menu .btn-edit').click(function () {
        if(isEdit){
            $('.url-card .remove-site,#add-site').hide();
            $('.url-card .remove-site,.add-custom-site').hide();
            $('.url-card .remove-cm-site').hide();
            $('.customize-sites').removeClass('edit');
            ioSortable();
            $('.customize-menu .btn-edit').html("编辑");
        }else{
            $('.url-card .remove-site,#add-site').show();
            $('.url-card .remove-site,.add-custom-site').show();
            $('.url-card .remove-cm-site').show();
            $('.customize-sites').addClass('edit');
            ioSortable();
            $('.customize-menu .btn-edit').html("确定");
        }
        isEdit = !isEdit;
    }); 
    function addSiteList(site){
        var sites = getItem("myLinks");
        //判断是否重复
        for (var i = 0; i < sites.length; i++) {
            if(sites[i].url==site.url)
            {
                showAlert(JSON.parse('{"status":4,"msg":"该网址已经存在了 --."}'));
                return;
            }
        }
        sites.unshift(site);
        addSite(site,false,false);
        setItem(sites,"myLinks");
    }
    function addSite(site,isLive,isHeader) {
        if(!isLive) $('.customize_nothing').remove();
        else $('.customize_nothing_click').remove(); 
        var url_f,matches = site.url.match(/^(?:https?:\/\/)?((?:[-A-Za-z0-9]+\.)+[A-Za-z]{2,6})/);
        if (!matches || matches.length < 2) url_f=site.url; 
        else {
            url_f=matches[0];
            if(theme.urlformat == '1')
                url_f = matches[1];
        } 
        var newSite = $('<div class="url-card  col-6 '+theme.classColumns+' col-xxl-10a">'+
            '<div class="url-body mini"><a href="'+site.url+'" target="_blank" class="card new-site mb-3 site-'+site.id+'" data-id="'+site.id+'" data-url="'+site.url+'" data-toggle="tooltip" data-placement="bottom" title="'+site.name+'" rel="external nofollow">'+
                '<div class="card-body" style="padding:0.4rem 0.5rem;">'+
                '<div class="url-content d-flex align-items-center">'+
                    '<div class="url-img rounded-circle mr-2 d-flex align-items-center justify-content-center">'+
                        '<img src="' + theme.icourl + url_f + theme.icopng + '">'+
                    '</div>'+
                    '<div class="url-info flex-fill">'+
                        '<div class="text-sm overflowClip_1">'+
                            '<strong>'+site.name+'</strong>'+
                        '</div>'+
                    '</div>'+
                '</div>'+
                '</div>'+
            '</a></div>' +
            '<a href="javascript:;" class="text-center remove-site" data-id="'+site.id+'" style="display: none"><i class="iconfont icon-close-circle"></i></a>'+
        '</div>');
        if(isLive){
            if(isHeader)
                $(".my-click-list").prepend(newSite);
            else
                $(".my-click-list").append(newSite);
            newSite.children('.remove-site').on("click",removeLiveSite);
        } else {
            $("#add-site").before(newSite);
            newSite.children('.remove-site').on("click",removeSite);
        }
        if(isEdit)
            newSite.children('.remove-site').show();
        if(isPC()) $('.new-site[data-toggle="tooltip"]').tooltip({ trigger: 'hover' });
    }
    function getItem(key) {
        var a = window.localStorage.getItem(key);
        return a ? a = JSON.parse(a) : [];
    }
    function setItem(sites,key) {
        window.localStorage.setItem(key, JSON.stringify(sites));
    }
    function intoSites(isLive) {
        var sites = getItem( isLive ? "livelists" : "myLinks" );
        if(sites.length && !isLive && !$("#add-site")[0]){  
            $(".customize_nothing.custom-site").children(".nothing").html('<a href="javascript:;" class="add-new-custom-site" data-action="add_custom_urls" data-term_name="我的导航" data-urls="'+Base64.encode(JSON.stringify( sites ))+'" >您已登录，检测到您的设备上有数据，点击<strong style="color:#db2323">同步到服务器</strong>。</a>');
            return;
        }
        if (sites.length) {
            for (var i = 0; i < sites.length; i++) {
                addSite(sites[i],isLive,false);
            }
        }
    }
    function removeSite() {
        var id = $(this).data("id"), 
            sites = getItem("myLinks");
        for (var i = 0; i < sites.length; i++){
            if ( parseInt(sites[i].id) === parseInt(id)) {
                console.log(sites[i].id, id);
                sites.splice(i, 1);
                break;
            }
        }
        setItem(sites,"myLinks");
        $(this).parent().remove();
    }
    function removeLiveSite() {
        var id = $(this).data("id"), 
            sites = getItem("livelists");
        for (var i = 0; i < sites.length; i++){
            if ( parseInt(sites[i].id) === parseInt(id)) {
                console.log(sites[i].id, id);
                sites.splice(i, 1);
                break;
            }
        }
        setItem(sites,"livelists");
        $(this).parent().remove();
    }
    $(document).on('click', '.add-new-custom-site', function(event) { 
        var t = $(this);
        $.ajax({
            url: theme.ajaxurl,
            type: 'POST', 
            dataType: 'json',
            data : t.data(),
        })
        .done(function(response) {   
            showAlert(response);
        })
        .fail(function() { 
            showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
        }) 
    });
    $(".add-custom-site-form").on("submit", function() {
        var t = $(this); 
        var tt = this;
        var url = t.find("input[name=url]").val();
        var name = t.find("input[name=url_name]").val();
        var term_id = t.find('input:radio:checked').val(); 
        var term_name = t.find('input[name=term_name]').val();  
        if(term_name=='' && term_id==undefined){
            showAlert(JSON.parse('{"status":3,"msg":"为什么不选分类"}'));
            return false;
        }
        $.ajax({
            url: theme.ajaxurl,
            type: 'POST', 
            dataType: 'json',
            data : t.serialize()+"&action=add_custom_url",
        })
        .done(function(response) {   
            if(response.status !=1){
                showAlert(response);
                return;
            }
            var url_f,matches = url.match(/^(?:https?:\/\/)?((?:[-A-Za-z0-9]+\.)+[A-Za-z]{2,6})/);
            if (!matches || matches.length < 2) url_f=url; 
            else {
                url_f=matches[0];
                if(theme.urlformat == '1')
                    url_f = matches[1];
            } 
            var id = response.id;
            var newSite = $('<div id="url-'+id+'" class="url-card sortable col-6 '+theme.classColumns+' col-xxl-10a">'+
            '<div class="url-body mini"><a href="'+url+'" target="_blank" class="card new-site mb-3 site-'+id+'" data-id="'+id+'" data-url="'+url+'" data-toggle="tooltip" data-placement="bottom" title="'+name+'" rel="external nofollow">'+
                '<div class="card-body" style="padding:0.4rem 0.5rem;">'+
                '<div class="url-content d-flex align-items-center">'+
                    '<div class="url-img rounded-circle mr-2 d-flex align-items-center justify-content-center">'+
                        '<img src="' + theme.icourl + url_f + theme.icopng + '">'+
                    '</div>'+
                    '<div class="url-info flex-fill">'+
                        '<div class="text-sm overflowClip_1">'+
                            '<strong>'+name+'</strong>'+
                        '</div>'+
                    '</div>'+
                '</div>'+
                '</div>'+
            '</a></div>' +
            '<a href="javascript:;" class="text-center remove-cm-site" data-action="delete_custom_url" data-id="'+id+'"><i class="iconfont icon-close-circle"></i></a>'+
            '</div>');
            $(".add-custom-site[data-term_id="+term_id+"]").before(newSite); 
            tt.reset();
            tt.querySelector("input").focus();
            t.find(".btn-close-fm").click();
            showAlert(JSON.parse('{"status":1,"msg":"添加成功。"}'));
        })
        .fail(function() {  
            showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
            return;
        })
    });
    $(document).on("click",'.url-card .remove-cm-site', function(event){ 
        var t = $(this); 
        t.addClass('disabled');
        $.ajax({
            url: theme.ajaxurl,
            type: 'POST', 
            dataType: 'json',
            data : t.data(),
        })
        .done(function(response) {   
            if(response.status == 1){
                t.parent().remove();
            }
            t.removeClass('disabled');
            showAlert(response);
        })
        .fail(function() { 
            t.removeClass('disabled');
            showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
        }) 
    });
    function ioSortable() {
        if($('.customize-sites').hasClass('edit')){
            if(isPC()) $('.customize-sites .new-site[data-toggle="tooltip"]').tooltip('disable');
            //$('.customize-sites').find('a').attr('href','javascript:void(0)');
            $('.customize-sites .site-list').sortable({
                items: '.sortable', 
                containment: ".main-content",
                //'placeholder': "ui-state-highlight",
                update : function(e, ui) {
                    $('.customize-sites .site-list').sortable('disable');
                    var term_id = $(this).data('term_id');
                    var order   = $(this).sortable('serialize');
                    
                    
                    var queryData = { "action": "update_custom_url_order", "term_id" : term_id, "order" : order };
                    $.ajax({
                        url: theme.ajaxurl,
                        type: 'POST',
                        data: queryData,
                        cache: false,
                        dataType: "json",
                        success: function(data){
                            if(data.status != 1){
                                showAlert(data);
                            }
                            $('.customize-sites .site-list').sortable('enable');
                        },
                        error: function(html){
                            $('.customize-sites .site-list').sortable('enable');
                            showAlert(JSON.parse('{"status":4,"msg":"网络错误 --."}'));
                        }
                    });
                
                }
            }); 
        }else{
            if(isPC()) $('.customize-sites .new-site[data-toggle="tooltip"]').tooltip('enable');
            //$('.customize-sites').find('a').attr('href',$(this).data('url'));
            $( ".customize-sites .site-list" ).sortable( "destroy" );
        }

    }

    $("input[name=term_name]").focus(function(){
        var this_input = $("input[name=term_id]"); 
        this_input.prop('checked', false);
    }); 
    $('.form_custom_term_id').on("click", function(event){ 
        $("input[name=term_name]").val("");
    });
    $(document).on('click', '.url-card a.card', function(event) {
        var site = {
            id: $(this).data("id"),
            name: $(this).find("strong").html(),
            url: $(this).data("url")
        };
        if(site.url==="")
            return;
        var liveList = getItem("livelists");
        var isNew = true;
        for (var i = 0; i < liveList.length; i++){
            if (liveList[i].name === site.name) {
                isNew = false;
            }
        }
        if(isNew){
            var maxSite = theme.customizemax;
            if(liveList.length > maxSite-1){
                $(".my-click-list .site-"+liveList[maxSite-1].id).parent().remove();
                liveList.splice(maxSite-1, 1);
            }
            addSite(site,true,true);
            liveList.unshift(site);
            setItem(liveList,"livelists");
        }
    });
    // 搜索模块（统一独立容器 + 站内轻量检索 + 外部联想默认关闭） -----------------------
    function safeStorageGet(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }
    function safeStorageSet(key, val) {
        try { window.localStorage.setItem(key, val); } catch (e) {}
    }

    var siteIndexCache = null;
    function buildSiteIndex() {
        if (siteIndexCache) return siteIndexCache;
        var map = new Map();
        var list = [];
        var currentCat = '常用工具';
        $('#content').children().each(function() {
            var $el = $(this);
            if ($el.is('h4')) {
                currentCat = $el.text().replace(/\s+/g, ' ').trim() || currentCat;
                return;
            }
            var $h4 = $el.find('h4').first();
            if ($h4.length) {
                currentCat = $h4.text().replace(/\s+/g, ' ').trim() || currentCat;
                return;
            }
            $el.find('.url-card a.card').each(function() {
                var $card = $(this);
                var title = $card.find('strong').text().replace(/\s+/g, ' ').trim();
                if (!title) return;
                var isPending = $card.attr('data-pending-url') === 'true';
                var url = isPending ? '' : ($card.attr('href') || '').trim();
                var desc = ($card.find('p').text() || $card.attr('data-original-title') || '').replace(/\s+/g, ' ').trim();
                var host = '';
                if (url) {
                    try {
                        host = new URL(url, window.location.href).hostname.replace(/^www\./, '').toLowerCase();
                    } catch (e) {}
                }
                var key = url ? url.replace(/\/+$/, '').toLowerCase() : ('pending:' + title.toLowerCase());
                var existing = map.get(key);
                if (existing) {
                    if (existing.categories.indexOf(currentCat) === -1) {
                        existing.categories.push(currentCat);
                    }
                    if (!existing.desc && desc) existing.desc = desc;
                    return;
                }
                var item = {
                    title: title,
                    titleLower: title.toLowerCase(),
                    url: url,
                    disabled: !url,
                    host: host,
                    desc: desc,
                    descLower: desc.toLowerCase(),
                    categories: [currentCat]
                };
                map.set(key, item);
                list.push(item);
            });
        });
        list.forEach(function(item) {
            item.categoriesText = item.categories.join(' · ');
            item.categoriesLower = item.categoriesText.toLowerCase();
        });
        siteIndexCache = list;
        return siteIndexCache;
    }

    function querySiteIndex(rawQuery) {
        var q = (rawQuery || '').trim().toLowerCase();
        if (!q) return [];
        var idx = buildSiteIndex();
        var hits = [];
        for (var i = 0; i < idx.length; i++) {
            var it = idx[i];
            var score = 0;
            if (it.titleLower === q) score = 1000;
            else if (it.titleLower.indexOf(q) === 0) score = 750;
            else if (it.host && it.host === q) score = 650;
            else if (it.titleLower.indexOf(q) !== -1) score = 450;
            else if (it.host && it.host.indexOf(q) !== -1) score = 320;
            else if (it.categoriesLower.indexOf(q) !== -1) score = 220;
            else if (it.descLower.indexOf(q) !== -1) score = 100;
            if (score > 0) hits.push({ item: it, score: score });
        }
        hits.sort(function(a, b) {
            if (b.score !== a.score) return b.score - a.score;
            if (a.item.disabled !== b.item.disabled) return a.item.disabled ? 1 : -1;
            return a.item.title.length - b.item.title.length;
        });
        return hits.slice(0, 8).map(function(h) { return h.item; });
    }

    var SITE_HISTORY_KEY = "af_site_search_history";
    var SITE_HISTORY_MAX = 5;
    function loadSiteHistory() {
        try {
            var raw = safeStorageGet(SITE_HISTORY_KEY);
            if (!raw) return [];
            var parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.filter(function(it) {
                return it && typeof it.label === "string" && it.label.trim();
            }).slice(0, SITE_HISTORY_MAX);
        } catch (e) {
            return [];
        }
    }
    function saveSiteHistory(list) {
        try {
            safeStorageSet(SITE_HISTORY_KEY, JSON.stringify((list || []).slice(0, SITE_HISTORY_MAX)));
        } catch (e) {}
    }
    function normalizeHistoryUrl(u) {
        return String(u || "").trim().replace(/\/+$/, "").toLowerCase();
    }
    function recordSiteHistory(entry) {
        if (!entry || !entry.label) return;
        var label = String(entry.label).replace(/\s+/g, " ").trim();
        if (!label) return;
        var url = entry.url ? String(entry.url).trim() : "";
        var normUrl = normalizeHistoryUrl(url);
        var query = entry.query ? String(entry.query).trim() : label;
        var list = loadSiteHistory().filter(function(it) {
            var itUrl = normalizeHistoryUrl(it.url);
            if (normUrl && itUrl) return itUrl !== normUrl;
            return it.label.toLowerCase() !== label.toLowerCase();
        });
        list.unshift({ label: label, url: url, query: query });
        saveSiteHistory(list.slice(0, SITE_HISTORY_MAX));
        renderSiteHistory();
    }
    $(document).on("click auxclick", "#content .url-card a.card, #content .url-card a.togo", function(ev) {
        if (ev.type === "auxclick" && ev.button !== 1) return;
        var $el = $(this);
        if ($el.attr("data-pending-url") === "true" || $el.attr("data-conflict-togo") === "true") return;
        var $body = $el.closest(".url-body");
        var $card = $el.hasClass("card") ? $el : $body.find("a.card").first();
        if (!$card.length || $card.attr("data-pending-url") === "true") return;
        var url = ($el.attr("href") || $card.attr("href") || "").trim();
        if (!url || url.charAt(0) === "#" || url.indexOf("javascript:") === 0) return;
        var title = $card.find("strong").text().replace(/\s+/g, " ").trim();
        if (!title) return;
        recordSiteHistory({ label: title, url: url, query: title });
    });
    $(window).on("storage pageshow", function(ev) {
        if (ev.type === "storage" && ev.originalEvent && ev.originalEvent.key && ev.originalEvent.key !== SITE_HISTORY_KEY) return;
        renderSiteHistory();
    });
    document.addEventListener("visibilitychange", function() {
        if (!document.hidden) renderSiteHistory();
    });
    function renderSiteHistory() {
        var list = loadSiteHistory();
        $(".s-search .search-group.group-site .site-history-list").each(function() {
            var $ul = $(this).empty();
            if (!list.length) {
                $ul.addClass("is-empty");
                return;
            }
            $ul.removeClass("is-empty");
            list.forEach(function(item, idx) {
                var $li = $('<li class="site-history-item"></li>');
                var $btn = $('<button type="button" class="site-history-chip"></button>')
                    .text(item.label)
                    .attr("title", item.label);
                if (idx === 0) $btn.addClass("is-latest");
                $btn.on("click", function() {
                    var $box = $(this).closest(".s-search");
                    if (item.url) {
                        recordSiteHistory(item);
                        openOnce(item.url);
                    } else {
                        var $inp = $box.find(".search-key");
                        activateSiteMode($box, false);
                        $inp.val(item.query || item.label).focus();
                        renderSiteSuggestions($box, $inp.val());
                    }
                });
                $li.append($btn);
                $ul.append($li);
            });
        });
    }

    function syncSearchContainer($box, $radio) {
        if (!$radio || !$radio.length) {
            $radio = $box.find('.hide-type-list input:radio:checked').first();
            if (!$radio.length) $radio = $box.find('.hide-type-list input:radio[id="type-baidu"], .hide-type-list input:radio[id="m_type-baidu"]').first();
            if (!$radio.length) $radio = $box.find('.hide-type-list input:radio').first();
            $radio.prop('checked', true);
        }
        $box.find('.search-group').removeClass("s-current");
        $radio.closest(".search-group").addClass("s-current");
        $box.find(".super-search-fm").attr("action", $radio.val() || "");
        $box.find(".search-key")
            .attr("placeholder", $radio.data("placeholder") || "输入关键字搜索")
            .attr("zhannei", $radio.val() === "zhannei" ? "true" : "");
    }
    function activateSiteMode($box, persist) {
        var $radio = $box.find('.hide-type-list input:radio[value="zhannei"]').first();
        var $tab = $box.find('.s-type-list label[data-id="group-site"]').first();
        if ($tab.length) {
            $box.find('.s-type-list label').removeClass('active');
            $tab.addClass('active');
            var $listWrap = $tab.closest('.s-type-list');
            if ($listWrap.hasClass('big')) toTarget($listWrap, false, false);
        }
        if ($radio.length) {
            $box.find('.hide-type-list input:radio').prop('checked', false);
            $radio.prop('checked', true);
            if (persist) {
                safeStorageSet("searchlistmenu", "group-site");
                safeStorageSet("searchlist", $radio.attr("id").replace(/^m_/, ""));
            }
        }
        syncSearchContainer($box, $radio);
        renderSiteHistory();
    }
    function intoSearch() {
        var savedType = safeStorageGet("searchlist");
        var savedMenu = safeStorageGet("searchlistmenu");
        $(".s-search").each(function() {
            var $box = $(this);
            var isModal = $box.closest('#search-modal').length > 0;
            var targetId = savedType ? (isModal ? "m_" + savedType.replace(/^m_/, "") : savedType.replace(/^m_/, "")) : "";
            var $radio = targetId ? $box.find('.hide-type-list input:radio').filter(function() { return this.id === targetId; }) : $();
            if ($radio.length) {
                $box.find('.hide-type-list input:radio').prop('checked', false);
                $radio.prop('checked', true);
            }
            var $tab = savedMenu ? $box.find('.s-type-list label[data-id="' + savedMenu + '"]') : $();
            if (!$tab.length || !$radio.length) {
                $tab = $box.find('.s-type-list label[data-id="group-a"]');
                $radio = $();
            }
            if ($tab.length) {
                $box.find('.s-type-list label').removeClass('active');
                $tab.addClass('active');
            }
            syncSearchContainer($box, $radio);
            var $bigList = $box.find(".s-type-list.big");
            if ($bigList.length) toTarget($bigList, false, false);
        });
        renderSiteHistory();
    }
    $(document).on('click', '.s-search .s-type-list label', function() {
        var $label = $(this);
        var $box = $label.closest(".s-search");
        $box.find('.s-type-list label').removeClass('active');
        $label.addClass('active');
        var groupId = $label.data("id");
        if (groupId) safeStorageSet("searchlistmenu", groupId);
        var forId = $label.attr("for");
        var $radio = forId ? $box.find('input:radio').filter(function() { return this.id === forId; }) : $();
        if (!$radio.length && groupId) {
            $radio = $box.find('.search-group.' + groupId + ' input:radio').first();
        }
        if ($radio.length) {
            $box.find('.hide-type-list input:radio').prop('checked', false);
            $radio.prop('checked', true);
            safeStorageSet("searchlist", $radio.attr("id").replace(/^m_/, ""));
        }
        syncSearchContainer($box, $radio);
        var $listWrap = $label.closest(".s-type-list");
        if ($listWrap.hasClass('big')) toTarget($listWrap, false, false);
        var $input = $box.find(".search-key");
        if ($input.attr("zhannei") === "true" && ($input.val() || "").trim()) {
            renderSiteSuggestions($box, $input.val());
        } else {
            hideTips($box);
        }
    });
    $(document).on('click change', '.s-search .hide-type-list .search-group input:radio', function() {
        var $radio = $(this);
        var $box = $radio.closest(".s-search");
        safeStorageSet("searchlist", $radio.attr("id").replace(/^m_/, ""));
        syncSearchContainer($box, $radio);
        var $input = $box.find(".search-key");
        $input.focus();
        if ($input.attr("zhannei") === "true" && ($input.val() || "").trim()) {
            renderSiteSuggestions($box, $input.val());
        } else {
            hideTips($box);
        }
    });

    // 中文输入法选词（IME）保护
    $(document).on("compositionstart", ".s-search .search-key", function() {
        $(this).data("composing", true);
    });
    $(document).on("compositionend", ".s-search .search-key", function() {
        var $input = $(this);
        $input.data("composing", false);
        if ($input.attr("zhannei") === "true") {
            renderSiteSuggestions($input.closest(".s-search"), $input.val());
        }
    });

    var lastSubmitStamp = 0;
    function openOnce(url) {
        if (!url) return;
        var now = Date.now();
        if (now - lastSubmitStamp < 180) return;
        lastSubmitStamp = now;
        window.open(url, "_blank", "noopener");
    }

    function cancelHideTips($box) {
        var t = $box.data("hideTimer");
        if (t) {
            clearTimeout(t);
            $box.removeData("hideTimer");
        }
    }

    function renderSiteSuggestions($box, rawQuery) {
        cancelHideTips($box);
        var q = (rawQuery || "").trim();
        var $tips = $box.find(".search-smart-tips");
        var $ul = $tips.find("ul").empty();
        listIndex = -1;
        if (!q) {
            $tips.hide();
            return;
        }
        var results = querySiteIndex(q);
        if (!results.length) {
            var $empty = $('<li class="site-hit-empty" role="option" aria-disabled="true"></li>');
            $empty.text("未找到与“" + q + "”相关的本站工具（仅站内检索）");
            $ul.append($empty);
            $tips.show();
            return;
        }
        results.forEach(function(item) {
            var $li = $('<li class="site-hit-item" role="option"></li>');
            if (item.disabled) {
                $li.addClass("is-disabled").attr("aria-disabled", "true");
            } else {
                $li.data("hit-url", item.url);
                $li.data("hit-title", item.title);
            }
            var $top = $('<div class="site-hit-top"></div>');
            $('<span class="site-hit-title"></span>').text(item.title).appendTo($top);
            $('<span class="site-hit-cat"></span>').text(item.categoriesText).appendTo($top);
            var $sub = $('<div class="site-hit-sub"></div>');
            var hostText = item.disabled ? "地址待补充" : (item.host || item.url);
            $('<span class="site-hit-host"></span>').text(hostText).appendTo($sub);
            if (item.desc) {
                $('<span class="site-hit-desc"></span>').text(" · " + item.desc).appendTo($sub);
            }
            $li.append($top, $sub);
            $li.on("mousedown click", function(ev) {
                ev.preventDefault();
                ev.stopPropagation();
                if (item.disabled || !item.url) return;
                recordSiteHistory({ label: item.title, url: item.url, query: item.title });
                hideTips($box);
                openOnce(item.url);
            });
            $ul.append($li);
        });
        $tips.show();
    }

    $(document).on("submit", ".s-search .super-search-fm", function(e) {
        e.preventDefault();
        var $form = $(this);
        var $box = $form.closest(".s-search");
        var $input = $form.find(".search-key");
        if ($input.data("composing")) return false;
        var raw = ($input.val() || "").trim();
        if (!raw) {
            $input.focus();
            return false;
        }
        if ($input.attr("zhannei") === "true") {
            var $sel = $box.find(".search-smart-tips ul li.site-hit-item.current").first();
            if (!$sel.length) {
                renderSiteSuggestions($box, raw);
                $sel = $box.find(".search-smart-tips ul li.site-hit-item:not(.is-disabled)").first();
            }
            var targetUrl = $sel.data("hit-url");
            var targetTitle = $sel.data("hit-title") || raw;
            if (targetUrl) {
                recordSiteHistory({ label: targetTitle, url: targetUrl, query: raw });
                hideTips($box);
                openOnce(targetUrl);
            }
            return false;
        }
        var action = $form.attr("action") || "https://www.baidu.com/s?wd=";
        openOnce(action + encodeURIComponent(raw));
        hideTips($box);
        return false;
    });

    var extSuggestTimer = null;
    var extSuggestSeq = 0;
    var listIndex = -1;
    function hideTips($box) {
        cancelHideTips($box);
        listIndex = -1;
        $box.find(".search-smart-tips").hide().find(".search-tips-list, ul").empty();
    }
    $(document).on("blur", ".s-search .smart-tips.search-key", function() {
        var $input = $(this);
        var $box = $input.closest(".s-search");
        cancelHideTips($box);
        $box.data("hideTimer", setTimeout(function() {
            $box.removeData("hideTimer");
            if (document.activeElement === $input[0]) return;
            hideTips($box);
        }, 180));
    });
    $(document).on("focus", ".s-search .smart-tips.search-key", function() {
        var $input = $(this);
        var $box = $input.closest(".s-search");
        cancelHideTips($box);
        if ($input.attr("zhannei") === "true" && ($input.val() || "").trim()) {
            renderSiteSuggestions($box, $input.val());
        }
    });
    $(document).on("keydown", ".s-search .smart-tips.search-key", function(e) {
        if (e.isComposing || e.keyCode === 229 || $(this).data("composing")) return;
        var $input = $(this);
        var $box = $input.closest(".s-search");
        var isSite = $input.attr("zhannei") === "true";
        var selector = isSite ? ".search-smart-tips ul li.site-hit-item:not(.is-disabled)" : ".search-smart-tips ul li";
        var $items = $box.find(selector);
        var count = $items.length;
        if (e.key === "Escape" || e.keyCode === 27) {
            if ($box.find(".search-smart-tips").is(":visible")) {
                e.stopPropagation();
                hideTips($box);
            }
            return;
        }
        if (!count) return;
        if (e.keyCode === 40) {
            e.preventDefault();
            listIndex = listIndex >= count - 1 ? 0 : listIndex + 1;
            $items.removeClass("current").eq(listIndex).addClass("current");
        } else if (e.keyCode === 38) {
            e.preventDefault();
            listIndex = listIndex <= 0 ? count - 1 : listIndex - 1;
            $items.removeClass("current").eq(listIndex).addClass("current");
        }
    });
    $(document).on("input", ".s-search .smart-tips.search-key", function() {
        var $input = $(this);
        var $box = $input.closest(".s-search");
        if ($input.data("composing")) return;
        var val = ($input.val() || "").trim();
        var isSite = $input.attr("zhannei") === "true";
        if (isSite) {
            renderSiteSuggestions($box, val);
            return;
        }
        if (!val || window.__enableExternalSuggest !== true) {
            hideTips($box);
            return;
        }
        clearTimeout(extSuggestTimer);
        var seq = ++extSuggestSeq;
        extSuggestTimer = setTimeout(function() {
            $.ajax({
                type: "GET",
                url: "https://suggestion.baidu.com/su",
                data: { wd: val },
                dataType: "jsonp",
                jsonp: "cb",
                timeout: 2500,
                success: function(res) {
                    if (seq !== extSuggestSeq) return;
                    var arr = (res && Array.isArray(res.s)) ? res.s.slice(0, 8) : [];
                    var $ul = $box.find(".search-smart-tips ul").empty();
                    if (!arr.length) { $box.find(".search-smart-tips").hide(); return; }
                    arr.forEach(function(item) {
                        $('<li role="option"></li>').text(String(item)).appendTo($ul).on("mousedown", function(ev) {
                            ev.preventDefault();
                            $input.val($(this).text());
                            hideTips($box);
                            $box.find(".super-search-fm").submit();
                        });
                    });
                    listIndex = -1;
                    $box.find(".search-smart-tips").show();
                },
                error: function() {
                    if (seq === extSuggestSeq) hideTips($box);
                }
            });
        }, 220);
    });

    // 全局 "/" 快捷键进入站内查找 + 弹窗分类触摸展开 + 弹窗焦点管理
    $(document).on('click', '#modal-search .s-type > span', function(e) {
        e.stopPropagation();
        $(this).closest('.s-type').toggleClass('open');
    });
    $(document).on('click', '#modal-search .s-type-list label', function() {
        $(this).closest('.s-type').removeClass('open');
    });
    var lastModalTrigger = null;
    $('#search-modal').on('show.bs.modal', function(ev) {
        lastModalTrigger = (ev && ev.relatedTarget) || document.activeElement;
    }).on('shown.bs.modal', function() {
        var $modalInput = $('#m_search-text');
        $modalInput.focus();
        if ($modalInput.attr("zhannei") === "true" && ($modalInput.val() || "").trim()) {
            renderSiteSuggestions($('#modal-search'), $modalInput.val());
        }
    }).on('hidden.bs.modal', function() {
        hideTips($('#modal-search'));
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            try { lastModalTrigger.focus(); } catch (e) {}
        }
        lastModalTrigger = null;
    });

    $(document).on("keydown", function(e) {
        if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key !== "/") return;
        var active = document.activeElement;
        if (active) {
            var tag = (active.tagName || "").toUpperCase();
            var inputType = tag === "INPUT" ? (active.type || "text").toLowerCase() : "";
            var isTextInput = tag === "TEXTAREA" || tag === "SELECT" || active.isContentEditable || (tag === "INPUT" && inputType !== "radio" && inputType !== "checkbox" && inputType !== "button" && inputType !== "submit");
            if (isTextInput) return;
        }
        e.preventDefault();
        var $modal = $('#search-modal');
        if ($modal.hasClass('show')) {
            activateSiteMode($('#modal-search'), false);
            $('#m_search-text').focus().select();
        } else {
            activateSiteMode($('#search'), false);
            if (window.scrollY > 200) {
                $('html, body').animate({ scrollTop: 0 }, 220);
            }
            $('#search-text').focus().select();
        }
    });
    $('.nav-login-user.dropdown').hover(function(){
        if(!$(this).hasClass('show'))
            $(this).children('a').click();
    },function(){
        //$(this).removeClass('show');
        //$(this).children('a').attr('aria-expanded',false);
        //$(this).children('.dropdown-menu').removeClass('show');
    });
    $('#add-new-sites-modal').on('show.bs.modal', function (event) {
        var button = $(event.relatedTarget); 
        var modal = $(this);
        modal.find('[name="term_id"]').val(  button.data('terms_id') );
        modal.find('[name="url"]').val(  button.data('new_url') );
        modal.find('[name="url_name"]').val('');
        modal.find('[name="url_summary"]').removeClass('is-invalid').val('');
        button.data('new_url','');
        var _url = modal.find('[name="url"]').val();
        if(_url!=''){
            getUrlInfo(_url,modal);
            urlStartValue = _url;
        }
    });
    var urlStartValue = '';
    $('#modal-new-url').on('blur',function(){
        var t = $(this);
        if(t.val()!=''){
            if(isURL(t.val())){
                if(urlStartValue!=t.val()){
                    urlStartValue = t.val();
                    getUrlInfo(t.val(),$('.add_new_sites_modal'));
                }
            }else{
                showAlert(JSON.parse('{"status":4,"msg":"URL 无效！"}'));
            }
        }
    });
    $('#modal-new-url-summary').on('blur',function(){
        var t = $(this);
        if(t.val()!=''){
            t.removeClass('is-invalid');
        }
    });
    function getUrlInfo(_url,modal){
        $('#modal-new-url-ico').show();
		$.post("//apiv2.iotheme.cn/webinfo/get.php", { url: _url ,key: theme.apikey },function(data,status){ 
			if(data.code==0){
                $('#modal-new-url-ico').hide();
				$("#modal-new-url-summary").addClass('is-invalid');
			}
			else{
                $('#modal-new-url-ico').hide();
                if(data.site_title=="" && data.site_description==""){
                    $("#modal-new-url-summary").addClass('is-invalid');
                }else{
                    modal.find('[name="url_name"]').val(data.site_title);   
                    modal.find('[name="url_summary"]').val(data.site_description);
                }
			}
		}).fail(function () {
            $('#modal-new-url-ico').hide();
			$(".refre_msg").html('访问超时，请再试试，或者手动填写').show(200).delay(4000).hide(200);
		});
    }
})(jQuery);
function isURL(URL){
    var str=URL;
    var Expression=/http(s)?:\/\/([\w-]+\.)+[\w-]+(\/[\w- .\/?%&=]*)?/;
    var objExp=new RegExp(Expression);
    if(objExp.test(str)==true){
        return true;
    }else{
        return false;
    }
}
function isPC() {
    let u = navigator.userAgent;
    let Agents = ["Android", "iPhone", "webOS", "BlackBerry", "SymbianOS", "Windows Phone", "iPad", "iPod"];
    let flag = true;
    for (let i = 0; i < Agents.length; i++) {
        if (u.indexOf(Agents[i]) > 0) {
            flag = false;
            break;
        }
    }
    return flag;
}
function chack_name(str){
    //var pattern = RegExp(/[( )(\ )(\~)(\!)(\@)(\#)(\$)(\%)(\^)(\&)(\*)(\()(\))(\-)(\_)(\+)(\=)(\[)(\])(\{)(\})(\|)(\\)(\;)(\:)(\')(\")(\,)(\.)(\/)(\<)(\>)(\»)(\«)(\“)(\”)(\?)(\)]+/);
    var pattern = RegExp(/[( )(\ )(\~)(\!)(\@)(\#)(\$)(\%)(\^)(\*)(\()(\))(\+)(\=)(\[)(\])(\{)(\})(\\)(\;)(\:)(\')(\")(\,)(\.)(\/)(\<)(\>)(\»)(\«)(\“)(\”)(\?)(\)]+/);
    if (pattern.test(str)){
        return true;
    }
    return false;
}
function showAlert(data) {
    var title,alert,ico;
    switch(data.status) {
        case 1: 
            title = '成功';
            alert='success';
            ico='icon-adopt';
            break;
        case 2: 
            title = '信息';
            alert='info';
            ico='icon-tishi';
            break;
        case 3: 
            title = '警告';
            alert='warning';
            ico='icon-warning';
            break;
        case 4: 
            title = '错误';
            alert='danger';
            ico='icon-close-circle';
            break;
        default: 
    } 
    var msg = data.msg;
    if(!$('#alert_placeholder').hasClass('text-sm')){
        $('body').append('<div id="alert_placeholder" class="text-sm" style="position: fixed;bottom: 10px;right: 10px;z-index: 2000;text-align: right;text-align: -webkit-right"></div>')
    }
    $html = $('<div class="alert-body" style="display:none;"><div class="alert alert-'+alert+' text-lg pr-4 pr-md-5" style="text-align:initial"><i class="iconfont '+ico+' icon-lg" style="vertical-align: middle;margin-right: 10px"></i><span style="vertical-align:middle">'+title+'</span><br><span class="text-md" style="margin-left:30px;vertical-align:middle">'+msg+'</span></div></div>');
    $('#alert_placeholder').append( $html );//prepend
    $html.show(200).delay(3500).hide(300, function(){ $(this).remove() }); 
} 
function toTarget(menu, padding, isMult) {
    var slider =  menu.children(".anchor");
    var target = menu.children(".hover").first() ;
    if (target && 0 < target.length){
    }
    else{
        if(isMult)
            target = menu.find('.active').parent();
        else
            target = menu.find('.active');
    }
    if(0 < target.length){
        if(padding)
        slider.css({
            left: target.position().left + target.scrollLeft() + "px",
            width: target.outerWidth() + "px",
            opacity: "1"
        });
        else
        slider.css({
            left: target.position().left + target.scrollLeft() + (target.outerWidth()/4) + "px",
            width: target.outerWidth()/2 + "px",
            opacity: "1"
        });
    }
    else{
        slider.css({
            opacity: "0"
        })
    }
}
var ioadindex = 0;
function loadingShow(parent = "body"){
    if($('.load-loading')[0]){
        ioadindex ++;
        return $('.load-loading');
    }
    var load = $('<div class="load-loading" style="display:none"><div class="bg"></div><div class="rounded-lg bg-light" style="z-index:1"><div class="spinner-border m-4" role="status"><span class="sr-only">Loading...</span></div></div></div>');
    $(parent).prepend(load);
    load.fadeIn(200);
    return load;
}
function loadingHid(load){
    if(ioadindex>0)
        ioadindex--;
    else{
        ioadindex = 0;
        load.fadeOut(300,function(){ load.remove() });
    }
}
function ioPopupTips(type, msg, callBack) {
	var ico = '';
    switch(type) {
        case 1: 
            ico='icon-adopt';
            break;
        case 2: 
            ico='icon-tishi';
            break;
        case 3: 
            ico='icon-warning';
            break;
        case 4: 
            ico='icon-close-circle';
            break;
        default: 
    } 
	var c = type==1 ? 'tips-success' : 'tips-error';
	var html = '<section class="io-bomb '+c+' io-bomb-sm io-bomb-open">'+
					'<div class="io-bomb-overlay"></div>'+
                    '<div class="io-bomb-body text-center">'+
                        '<div class="io-bomb-content bg-white px-5"><i class="iconfont '+ico+' icon-8x"></i>'+
                            '<p class="text-md mt-3">'+msg+'</p>'+
                        '</div>'+
                    '</div>'+
                '</section>';
    var tips = $(html);
	$('body').addClass('modal-open').append(tips);
	setTimeout(function(){
        $('body').removeClass('modal-open');
        if ($.isFunction(callBack)) callBack(true); 
		tips.removeClass('io-bomb-open').addClass('io-bomb-close');
		setTimeout(function(){
			tips.removeClass('io-bomb-close');
			setTimeout(function(){
				tips.remove();
			}, 200);
		},400);
	},2000);
}
function ioPopup(type, html, maskStyle, btnCallBack) {
	var maskStyle = maskStyle ? 'style="' + maskStyle + '"' : '';
	var size = '';
	if( type == 'big' ){
		size = 'io-bomb-lg';
	}else if( type == 'no-padding' ){
		size = 'io-bomb-nopd';
	}else if( type == 'cover' ){
		size = 'io-bomb-cover io-bomb-nopd';
	}else if( type == 'full' ){
		size = 'io-bomb-xl';
	}else if( type == 'small' ){
		size = 'io-bomb-sm';
	}else if( type == 'confirm' ){
		size = 'io-bomb-md';
	}
	var template = '\
	<div class="io-bomb ' + size + ' io-bomb-open">\
		<div class="io-bomb-overlay" ' + maskStyle + '></div>\
		<div class="io-bomb-body text-center">\
			<div class="io-bomb-content bg-white">\
				'+html+'\
			</div>\
			<div class="btn-close-bomb mt-2">\
                <i class="iconfont icon-close-circle"></i>\
            </div>\
		</div>\
	</div>\
	';
	var popup = $(template);
	$('body').addClass('modal-open').append(popup);
	var close = function(){
        $('body').removeClass('modal-open');
		$(popup).removeClass('io-bomb-open').addClass('io-bomb-close');
		setTimeout(function(){
			$(popup).removeClass('io-bomb-close');
			setTimeout(function(){
				popup.remove();
			}, 200);
		},600);
	}
	$(popup).on('click touchstart', '.btn-close-bomb i, .io-bomb-overlay', function(event) {
		event.preventDefault();
        if ($.isFunction(btnCallBack)) btnCallBack(true); 
		close();
	}); 
	return popup;
} 
function ioConfirm(message, btnCallBack) {
	var template = '\
	<div class="io-bomb io-bomb-confirm io-bomb-open">\
		<div class="io-bomb-overlay"></div>\
		<div class="io-bomb-body">\
			<div class="io-bomb-content bg-white">\
				'+message+'\
                <div class="text-center mt-3">\
                    <button class="btn btn-danger mx-2" onclick="_onclick(true);">确定</button>\
                    <button class="btn btn-light mx-2" onclick="_onclick(false);">取消</button>\
                </div>\
			</div>\
		</div>\
	</div>\
	';
	var popup = $(template);
	$('body').addClass('modal-open').append(popup);
    _onclick = function (r) { 
        close();
        if ($.isFunction(btnCallBack)) btnCallBack(r); 
    };
	var close = function(){
        $('body').removeClass('modal-open');
		$(popup).removeClass('io-bomb-open').addClass('io-bomb-close');
		setTimeout(function(){
			$(popup).removeClass('io-bomb-close');
			setTimeout(function(){
				popup.remove();
			}, 200);
		},600);
	}
	return popup;
}
console.log("\n %c WebStack-Hugo 导航主题 By ShumLab %c https://www.shumlab.com/ \n", "color: #ffffff; background: #f1404b; padding:5px 0;", "background: #030307; padding:5px 0;");

/**
 * Minified by jsDelivr using Terser v5.3.5.
 * Original file: /npm/js-base64@3.6.0/base64.js
 *
 * Do NOT use SRI with dynamically generated files! More information: https://www.jsdelivr.com/using-sri-with-dynamic-files
 */
!function(e,t){"object"==typeof exports&&"undefined"!=typeof module?module.exports=t():"function"==typeof define&&define.amd?define(t):function(){const r=e.Base64,o=t();o.noConflict=()=>(e.Base64=r,o),e.Meteor&&(Base64=o),e.Base64=o}()}("undefined"!=typeof self?self:"undefined"!=typeof window?window:"undefined"!=typeof global?global:this,(function(){"use strict";const e="3.6.0",t="function"==typeof atob,r="function"==typeof btoa,o="function"==typeof Buffer,n="function"==typeof TextDecoder?new TextDecoder:void 0,a="function"==typeof TextEncoder?new TextEncoder:void 0,f=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="],i=(e=>{let t={};return e.forEach(((e,r)=>t[e]=r)),t})(f),c=/^(?:[A-Za-z\d+\/]{4})*?(?:[A-Za-z\d+\/]{2}(?:==)?|[A-Za-z\d+\/]{3}=?)?$/,u=String.fromCharCode.bind(String),s="function"==typeof Uint8Array.from?Uint8Array.from.bind(Uint8Array):(e,t=(e=>e))=>new Uint8Array(Array.prototype.slice.call(e,0).map(t)),d=e=>e.replace(/[+\/]/g,(e=>"+"==e?"-":"_")).replace(/=+$/m,""),l=e=>e.replace(/[^A-Za-z0-9\+\/]/g,""),h=e=>{let t,r,o,n,a="";const i=e.length%3;for(let i=0;i<e.length;){if((r=e.charCodeAt(i++))>255||(o=e.charCodeAt(i++))>255||(n=e.charCodeAt(i++))>255)throw new TypeError("invalid character found");t=r<<16|o<<8|n,a+=f[t>>18&63]+f[t>>12&63]+f[t>>6&63]+f[63&t]}return i?a.slice(0,i-3)+"===".substring(i):a},p=r?e=>btoa(e):o?e=>Buffer.from(e,"binary").toString("base64"):h,y=o?e=>Buffer.from(e).toString("base64"):e=>{let t=[];for(let r=0,o=e.length;r<o;r+=4096)t.push(u.apply(null,e.subarray(r,r+4096)));return p(t.join(""))},A=(e,t=!1)=>t?d(y(e)):y(e),b=e=>{if(e.length<2)return(t=e.charCodeAt(0))<128?e:t<2048?u(192|t>>>6)+u(128|63&t):u(224|t>>>12&15)+u(128|t>>>6&63)+u(128|63&t);var t=65536+1024*(e.charCodeAt(0)-55296)+(e.charCodeAt(1)-56320);return u(240|t>>>18&7)+u(128|t>>>12&63)+u(128|t>>>6&63)+u(128|63&t)},g=/[\uD800-\uDBFF][\uDC00-\uDFFFF]|[^\x00-\x7F]/g,B=e=>e.replace(g,b),x=o?e=>Buffer.from(e,"utf8").toString("base64"):a?e=>y(a.encode(e)):e=>p(B(e)),C=(e,t=!1)=>t?d(x(e)):x(e),m=e=>C(e,!0),U=/[\xC0-\xDF][\x80-\xBF]|[\xE0-\xEF][\x80-\xBF]{2}|[\xF0-\xF7][\x80-\xBF]{3}/g,F=e=>{switch(e.length){case 4:var t=((7&e.charCodeAt(0))<<18|(63&e.charCodeAt(1))<<12|(63&e.charCodeAt(2))<<6|63&e.charCodeAt(3))-65536;return u(55296+(t>>>10))+u(56320+(1023&t));case 3:return u((15&e.charCodeAt(0))<<12|(63&e.charCodeAt(1))<<6|63&e.charCodeAt(2));default:return u((31&e.charCodeAt(0))<<6|63&e.charCodeAt(1))}},w=e=>e.replace(U,F),S=e=>{if(e=e.replace(/\s+/g,""),!c.test(e))throw new TypeError("malformed base64.");e+="==".slice(2-(3&e.length));let t,r,o,n="";for(let a=0;a<e.length;)t=i[e.charAt(a++)]<<18|i[e.charAt(a++)]<<12|(r=i[e.charAt(a++)])<<6|(o=i[e.charAt(a++)]),n+=64===r?u(t>>16&255):64===o?u(t>>16&255,t>>8&255):u(t>>16&255,t>>8&255,255&t);return n},E=t?e=>atob(l(e)):o?e=>Buffer.from(e,"base64").toString("binary"):S,v=o?e=>s(Buffer.from(e,"base64")):e=>s(E(e),(e=>e.charCodeAt(0))),D=e=>v(z(e)),R=o?e=>Buffer.from(e,"base64").toString("utf8"):n?e=>n.decode(v(e)):e=>w(E(e)),z=e=>l(e.replace(/[-_]/g,(e=>"-"==e?"+":"/"))),T=e=>R(z(e)),Z=e=>({value:e,enumerable:!1,writable:!0,configurable:!0}),j=function(){const e=(e,t)=>Object.defineProperty(String.prototype,e,Z(t));e("fromBase64",(function(){return T(this)})),e("toBase64",(function(e){return C(this,e)})),e("toBase64URI",(function(){return C(this,!0)})),e("toBase64URL",(function(){return C(this,!0)})),e("toUint8Array",(function(){return D(this)}))},I=function(){const e=(e,t)=>Object.defineProperty(Uint8Array.prototype,e,Z(t));e("toBase64",(function(e){return A(this,e)})),e("toBase64URI",(function(){return A(this,!0)})),e("toBase64URL",(function(){return A(this,!0)}))},O={version:e,VERSION:"3.6.0",atob:E,atobPolyfill:S,btoa:p,btoaPolyfill:h,fromBase64:T,toBase64:C,encode:C,encodeURI:m,encodeURL:m,utob:B,btou:w,decode:T,isValid:e=>{if("string"!=typeof e)return!1;const t=e.replace(/\s+/g,"").replace(/=+$/,"");return!/[^\s0-9a-zA-Z\+/]/.test(t)||!/[^\s0-9a-zA-Z\-_]/.test(t)},fromUint8Array:A,toUint8Array:D,extendString:j,extendUint8Array:I,extendBuiltins:()=>{j(),I()},Base64:{}};return Object.keys(O).forEach((e=>O.Base64[e]=O[e])),O}));
/**
 * Chrome Bookmarks Converter
 * v1.0.0
 *
 * Convert a standard exported Google Chrome bookmarks HTML file into a JavaScript oject structure.
 * 
 * Dependencies: jQuery (latest).
 *
 * @summary Use JavaScript to convert an exported Chrome bookmarks HTML file. Export the results to JSON.
 * @author Jason Snelders <jason@jsnelders.com>
 *
 * Created at     : 2019-11-14 22:34:00
 * Last modified  : 2019-11-14 22:34:00
 */
function ChromBookmarkConverter(){this.bookmarks={folders:[]},this.stripUnneededTags=function(a){return a=a.replace(/<p>/gi,""),a=a.replace(/<P>/gi,""),a=a.replace(/<dt>/gi,""),a=a.replace(/<DT>/gi,"")},this.processChromeBookmarksContent=function(a){var c,b=this;a=this.stripUnneededTags(a),c=$.parseHTML(a),$.each(c,function(a,c){if("DL"==c.tagName){var d={type:"folder",title:"未命名",items:[]};b.bookmarks.folders.push(d),b.processDL(c,1,d)}})},this.processDL=function(a,b,c){var d=this,e=0,f={},g={type:"folder",title:"",add_date:"",last_modified:"",items:[]},h={},i=$(a),j=!1;$.each(i.children(),function(a,i){var k,l,m,n,o,p,q,r,s;e+=1,k=b+"."+e,1==j&&i.tagName.toLowerCase()!="DL".toLowerCase()&&(j=!1,console.log("h3",f),g.items.push(f)),i.tagName.toLowerCase()=="DL".toLowerCase()&&(g={type:"folder",title:f.title,add_date:f.add_date,last_modified:f.last_modified,items:[]},1==j&&(j=!1),d.bookmarks.folders.push(g),d.processDL(i,k,g)),i.tagName.toLowerCase()=="H3".toLowerCase()&&(l=$(i),m=l.text()?l.text():"未命名",n=l.attr("add_date"),o=l.attr("last_modified"),f={type:"header",title:m,add_date:n,last_modified:o},j=!0),"a"==i.tagName.toLowerCase()&&isURL($(i).attr("href"))&&""!=$(i).text()&&(p=$(i),q=p.text(),r=p.attr("href"),s=p.attr("add_date"),p.attr("icon"),h={type:"link",title:q,href:r,add_date:s},c.items.push(h))})}}
