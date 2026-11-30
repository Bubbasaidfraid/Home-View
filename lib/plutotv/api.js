(function() {
	const axios = require('axios');
	const converter = require('xml-js');
	const utils = require('#lib/utils.js');

	const USERAGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Safari/605.1.15';
	let bootData = null;
	let channelList = null;
	let categoryList = null;
	let timelineList = null;

	const boot = async (region, clientID) => {
		const d = new Date;
		const clientTime = encodeURI(d.toISOString());

		const headers = {};
		if (region) headers['X-Forwarded-For'] = region;

		const resp = await axios.get(`https://boot.pluto.tv/v4/start?appName=web&appVersion=7.9.0-a9cca6b89aea4dc0998b92a51989d2adb9a9025d&deviceVersion=16.2.0&deviceModel=web&deviceMake=Chrome&deviceType=web&clientID=${clientID}&clientModelNumber=1.0.0&channelID=5a4d3a00ad95e4718ae8d8db&serverSideAds=true&constraints=&drmCapabilities=&blockingMode=&clientTime=${clientTime}`, {headers});

		bootData = resp.data;
		// fs.writeFileSync("/tmp/boot.json", JSON.stringify(bootData, null, " "));
		return bootData;
	}

	const channels = async (region) => {
		const jwt = bootData.sessionToken;

		const headers = {
			Authorization: `Bearer ${jwt}`
		};

		if (region) headers['X-Forwarded-For'] = region;

		const resp = await axios.get(`https://service-channels.clusters.pluto.tv/v2/guide/channels?channelIds=&offset=0&limit=1000&sort=number%3Aasc`, {headers});

		channelList = resp.data;
		// fs.writeFileSync("/tmp/channelsList.json", JSON.stringify(channelList, null, " "));
		return resp.data;
	}

	const categories = async (region) => {
		const jwt = bootData.sessionToken;

		const headers = {
			Authorization: `Bearer ${jwt}`
		};

		if (region) headers['X-Forwarded-For'] = region;
		const resp = await axios.get('https://service-channels.clusters.pluto.tv/v2/guide/categories', {
			headers
		});

		categoryList = resp.data;
		// fs.writeFileSync("/tmp/categoryList.json", JSON.stringify(categoryList, null, " "));
		return resp.data;
	}

	const timelines = async (region) => {
		const jwt = bootData.sessionToken;

		const headers = {
			Authorization: `Bearer ${jwt}`
		};

		if (region) headers['X-Forwarded-For'] = region;

		timelineList = { data: [] };
		for (let offset = -1; offset < 24; offset += 4) {
			const d = new Date;
			d.setHours(d.getHours() + offset);
			const channelIds = channelList.data.map(c => c.id);
			const chunkSize = 30;
			for (let i = 0; i < channelIds.length; i += chunkSize) {
				const chunks = channelIds.slice(i, i + chunkSize);
				const clientTime = encodeURI(d.toISOString());
				const resp = await axios.get(`https://service-channels.clusters.pluto.tv/v2/guide/timelines?start=${clientTime}&duration=240&channelIds=${chunks.join('%2C')}`, {headers});

				timelineList.data = timelineList.data.concat(resp.data.data);
			}
		}
		// fs.writeFileSync("/tmp/timelineList.json", JSON.stringify(timelineList, null, " "));
		// process.exit(0);
		return timelineList;
	}

	const generateM3U8 = async (
		region,
		group,
		regionalize,
		excludeGroups,
		excludeChannels,
		chno,
		xTvgUrl,
		vlcopts,
		xff,
		pipeopts
	) => {
		let numChannels = 0;
		let m3u8 = '#EXTM3U url-tvg="https://github.com/matthuisman/i.mjh.nz/raw/master/PlutoTV/us.xml.gz"\n\n#EXTINF:-1 tvg-id="AntennaTV.us" tvg-name="ANTENNA TV US" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Antenna_TV_logo.png" group-title="Cable TV",Antenna TV\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21062.m3u8\n\n#EXTINF:-1 tvg-id="awe.us" tvg-name="AWE" tvg-logo="https://static.epg.best/us/AWealthofEntertainment.us.png" group-title="Cable TV",AWE\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/269791.m3u8\n\n#EXTINF:-1 tvg-id="AWE+" tvg-name="AWE Plus" tvg-logo="https://uspto.report/TM/88923573/mark.png" group-title="Cable TV",AWE Plus\n\https://a-cdn.klowdtv.com/live1/aweint/playlist.m3u8\n\n#EXTINF:-1 tvg-id="Bravo.us" tvg-name="Bravo" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Bravo_2017.png" group-title="Cable TV",Bravo\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21069.m3u8\n\n#EXTINF:-1 tvg-id="CatchyComedy.us"" tvg-name="Catchy Comedy" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/decades-1.png" group-title="Cable TV",Catchy Comedy\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/20189.m3u8\n\n#EXTINF:-1 tvg-id="CoziTV.us" tvg-name="Cozi" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/cozi5.png" group-title="Cable TV",Cozi\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/11868.m3u8\n\n#EXTINF:-1 tvg-id="DestinationAmerica.us" tvg-name="Destination America" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Destination_America_2015.png" group-title="Cable TV",Destination America\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/14222.m3u8\n\n#EXTINF:-1 tvg-id="FXX.us" tvg-name="FXX" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/fxx-us.png" group-title="Cable TV",FXX\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21092.m3u8\n\n#EXTINF:-1 tvg-id="LaffMore.us" tvg-name="Laff More" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/laff.jpg" group-title="Cable TV",Laff More\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/17777.m3u8\n\n#EXTINF:-1 tvg-id="MeTV.us" tvg-name="MeTV" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/metv.png" group-title="Cable TV",MeTV\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21109.m3u8\n\n#EXTINF:-1 tvg-id="MeTV+.us" tvg-name="MeTV Plus" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/7/7e/MeTV%2B_%282021%29.png" group-title="Cable TV",METV Plus\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/324171.m3u8\n\n#EXTINF:-1 tvg-id="MeTvToons.us" tvg-name="MeTV Toons" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/2/2b/MeTV_Toons.png" group-title="Cable TV",MeTV Toons\n\https://sr-live-weigel1.akamaized.net/out/v1/0d1dbf29e64e47bc991796cc24fbeb97/index_2.m3u8\n\n#EXTINF:-1 tvg-id="More TV Sitcoms" tvg-name="More TV Sitcoms" tvg-logo="https://public-assets-pressexpress.s3.amazonaws.com/assets/pages/images/2024/08/01/MoreTvSitcomsPLUTO_Channel_1080x1080_HeroSquare-1824yaim.png" group-title="Cable TV",More TV Sitcoms\n\https://jmp2.uk/plu-6132619f9ddaa50007e7dd86.m3u8\n\n#EXTINF:-1 tvg-id="ShoutTV.us" tvg-name="Shout! TV" tvg-logo="https://play-lh.googleusercontent.com/kLxu4FV_m4wCYbiLZTnA3CSyQImcsUrD2LST5aMqnIninqatLCbm47v9WbFNjJPwt1jFse0FJVD3zyggDKZLaV0" group-title="Cable TV",Shout!TV\n\https://d1s1wrpgemt9re.cloudfront.net/Shout_TV.m3u8\n\n#EXTINF:-1 tvg-id="SmithsonianNetwork.us" tvg-name="Smithsonian Channel" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Smithsonian.png" group-title="Cable TV",Smithsonian Channel\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/31150.m3u8\n\n#EXTINF:-1 tvg-id="TBS.us" tvg-name="TBS" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/TBS_2015.png" group-title="Cable TV",TBS\n\https://turnerlive.warnermediacdn.com/hls/live/2023172/tbseast/slate/VIDEO_0_3564000.m3u8\n\n#EXTINF:-1 tvg-id="TNT.us" tvg-name="TNT" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/TNT_logo_1999.png" group-title="Cable TV",TNT\n\https://turnerlive.warnermediacdn.com/hls/live/2023168/tnteast/slate/VIDEO_0_3564000.m3u8\n\n#EXTINF:-1 tvg-id="TVLand.us" tvg-name="TV LAND" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/TV_Land_2015.png" group-title="Cable TV",TV LAND\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/46696.m3u8\n\n#EXTINF:-1 tvg-id="TVLandSitcoms.us" tvg-name="TV Land Sitcoms" tvg-logo="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9-Bq3CcDfrID7ccImoFTGl7xEp5ZMKS-lNErqafU_wg&s" group-title="Cable TV",TV Land Sitcoms\n\https://jmp2.uk/plu-5c2d64ffbdf11b71587184b8.m3u8\n\n#EXTINF:-1 tvg-id="USANetwork.us" tvg-name="USA Network" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/usa-us.png" group-title="Cable TV",USA Network\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/10252.m3u8\n\n#EXTINF:-1 tvg-id="FoxNewsChannel.us" tvg-name="Fox News Channel" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/foxnews.png" group-title="Locals",Fox News\n\https://tvsen6.aynaott.com/foxnews/index.m3u8\n\n#EXTINF:-1 tvg-id="TheWeatherChannel.us" tvg-name="The Weather Channel" tvg-logo="http://163.172.89.228/~msepg/logos/united-states/weather-channel-us.png" group-title="Locals",The Weather Channel\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21142.m3u8\n\n#EXTINF:-1 tvg-id="ABCWCVB.us" tvg-name="ABC Boston (WCVB)" tvg-logo="https://static.wikia.nocookie.net/logopedia/images/a/a8/WCVB_2008.png/revision/latest?cb=20211003190252" group-title="Locals",ABC Boston (WCVB)\n\http://31.43.191.125:8080/live/vip6001770656088/c394e34a0504/154501.m3u8\n\n#EXTINF:-1 tvg-id="CBSWBZ.us" tvg-name="CBS Boston (WBZ)" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/7/70/WBZ-TV_logo.png" group-title="Locals",CBS Boston (WBZ)\n\http://31.43.191.125:8080/live/vip6001770656088/c394e34a0504/154781.m3u8\n\n#EXTINF:-1 tvg-id="CBSWTVR.us" tvg-name="CBS 6 Richmond (WTVR)" tvg-logo="https://banner2.kisspng.com/20180720/fxa/kisspng-cbs-6-wtvr-tv-logo-brand-prince-william-public-library-system-5b52901586b827.5369758315321374935518.jpg" group-title="Locals",CBS 6 Richmond (WTVR)\n\https://aegis-cloudfront-1.tubi.video/d8fc1d6c-fd55-45c8-973b-b7327ee1a6e0/playlist.m3u8\n\n#EXTINF:-1 tvg-id="FOX25WFXT.us" tvg-name="FOX Boston (WFXT)" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/2/25/Wfxt_2011.png" group-title="Locals",FOX Boston (WFXT)\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/10034.m3u8\n\n#EXTINF:-1 tvg-id="NBC12WWBT.us" tvg-name="NBC 12 (WWBT) Richmond" tvg-logo="https://www.pngfind.com/pngs/m/304-3049903_event-partners-nbc-12-transparent-logo-hd-png.png" group-title="Locals",NBC 12 (WWBT) Richmond\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/324750.m3u8\n\n#EXTINF:-1 tvg-id="ABCEast_WABC.us" tvg-name="ABC EAST" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/abc-logo-2013-default-us.png" group-title="Locals",ABC EAST\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/22990.m3u8\n\n#EXTINF:-1 tvg-id="CBSEast_WCBS.us" tvg-name="CBS EAST" tvg-logo="https://logos-world.net/wp-content/uploads/2020/08/CBS-Logo.png" group-title="Locals",CBS EAST\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/326524.m3u8\n\n#EXTINF:-1 tvg-id="CBSEast_WCBS.us" tvg-name="CBS EAST" tvg-logo="https://logos-world.net/wp-content/uploads/2020/08/CBS-Logo.png" group-title="Locals",CBS EAST\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/9934.m3u8\n\n#EXTINF:-1 tvg-id="CWWGNT.us" tvg-name="CW EAST" tvg-logo="https://docdog.top/logo/countries/us/cw.png" group-title="Locals",CW EAST\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/269816.m3u8\n\n#EXTINF:-1 tvg-id="FoxEast_WNYW.us" tvg-name="FOX EAST" tvg-logo="https://docdog.top/logo/countries/us/fox.png" group-title="Locals",FOX EAST\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/120750.m3u8\n\n#EXTINF:-1 tvg-id="NBCEast_WNBC.us" tvg-name="NBC EAST" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/nbc-logo-2013-us.png" group-title="Locals",NBC EAST\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/46687.m3u8\n\n#EXTINF:-1 tvg-id="CookingChannel.us" tvg-name="Cooking Channel HD" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Cooking_Channel.png" group-title="Home + Food",Cooking Channel HD \n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/9229.m3u8\n\n#EXTINF:-1 tvg-id="FoodNetwork.us" tvg-name="Food Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/FoodNetLogo.png" group-title="Home + Food",Food Network\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21085.m3u8\n\n#EXTINF:-1 tvg-id="FoodNetwork.us" tvg-name="Food Network HD" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/FoodNetLogo.png" group-title="Home + Food",Food Network HD\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024.m3u8\n\n#EXTINF:-1 tvg-id="BBCHomAndGarden.us" tvg-name="BBC Home & Garden" tvg-logo="https://i.imgur.com/rC0pi1D.png" group-title="Home + Food",BBC Home & Garden\n\https://dbrb49pjoymg4.cloudfront.net/10001/99951178/hls/playlist.m3u8?ads.xumo_channelId=99951178\n\n#EXTINF:-1 tvg-id="HGTV.us" tvg-name="HGTV" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Home_Garden_Television.png" group-title="Home + Food",HGTV\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21099.m3u8\n\n#EXTINF:-1 tvg-id="HGTV.us" tvg-name="HGTV" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Home_Garden_Television.png" group-title="Home + Food",Home Network\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/7323.m3u8\n\n#EXTINF:-1 tvg-id="HOMEFUL.us" tvg-name="Homeful" tvg-logo="https://homefultv.com/wp-content/uploads/2023/03/Homeful_Logo_MintWhite-1280x324.png" group-title="Home + Food",Homeful\n\https://live-manifest.production-public.tubi.io/live/f6b960bc-57bb-431f-8879-22bb076fbce6/playlist.m3u8\n\n#EXTINF:-1 tvg-id="MagnoliaNetwork.us" tvg-name="DIY Network" tvg-logo="http://163.172.89.228/~msepg/logos/united-states/diy-network-us.png" group-title="Home + Food",DIY Network\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21108.m3u8\n\n#EXTINF:-1 tvg-id="MagnoliaNetwork.us" tvg-name="Magnolia Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/DIY_Network.png" group-title="Home + Food",Magnolia Network\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/10503.m3u8\n\n#EXTINF:-1 tvg-id="NBCLXHome.peacocktv" tvg-name="NBC LX Home" tvg-logo="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSc8AXuZoH-p8WZD8lgHNZcq0VeyremC_ZqdFmJKyfNEQ&s" group-title="Home + Food",NBC LX Home\n\https://plex-xumoent-ch485-e7l5l.fast.nbcuni.com/live/master_5.m3u8\n\n#EXTINF:-1 tvg-id="715945" tvg-name="WB Welcome Home" tvg-logo="https://www.imdb.com/title/tt8992540/mediaviewer/rm306803200/?ref_=tt_ov_i" group-title="Home + Food",WB Welcome Home\n\https://live-manifest.production-public.tubi.io/live/edb986fe-9600-4f83-8b6d-8593986f2f3a/playlist.m3u8\n\n#EXTINF:-1 tvg-id="FamilyFeudSteveHarvey.peacocktv" tvg-name="Family Feud Classic" tvg-logo="https://images.pluto.tv/channels/643f03b9d8436e0008edf021/colorLogoPNG.png" group-title="Gameshows",Family Feud Classic\n\https://amg00145-amg00145c3-xumo-us-3802.playouts.now.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="ThePriceIsRightTheBarkerEra.us@SD" tvg-name="The Price is Right: The Barker Era" tvg-logo="https://images.pluto.tv/channels/5f7791b8372da90007fd45e6/colorLogoPNG.png" group-title="Gameshows",The Price is Right: The Barker Era\n\https://amg00145-buzzr-bigballs-tpir-8min-rokuus-otcre.amagi.tv/playlist/amg00145-buzzr-bigballs-tpir-8min-rokuus/playlist.m3u8\n\n#EXTINF:-1 tvg-id="Supermarket Sweep" tvg-name="Supermarket Sweep" tvg-logo="https://images.pluto.tv/channels/649ddbfb6f29ec000874ca9e/colorLogoPNG.png" group-title="Gameshows",Supermarket Sweep\n\https://amg00145-letsplayinc-supermarketswep-xumo-59bvy.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="GameShowNetwork.us" tvg-name="Gameshow Network" tvg-logo="https://static.epg.best/us/GameShowNetwork.us.png" group-title="Gameshows",GameShow Network\n\https://a-cdn.klowdtv.com/live2/gsn_720p/playlist.m3u8\n\n#EXTINF:-1 tvg-id="AMC.us" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/AMC_logo_2019.svg/960px-AMC_logo_2019.svg.png" group-title="Movies",AMC\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/18925.m3u8\n\n#EXTINF:-1 tvg-id="Freeform.us" tvg-name="Freeform" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/freeform-us.png" group-title="Movies",Freeform\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/13370.m3u8\n\n#EXTINF:-1 tvg-id="Freeform.us" tvg-name="Freeform" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Freeform_2018.png" group-title="Movies",Freeform\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21089.m3u8\n\n#EXTINF:-1 tvg-id="FX.us" tvg-name="FX" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/fx-us.png" group-title="Movies",FX\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21091.m3u8\n\n#EXTINF:-1 tvg-id="FX.us" tvg-name="FX" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/fx-us.png" group-title="Movies",FX\n\http://4.30.180.36:8420/fx/index.m3u8?token=test\n\n#EXTINF:-1 tvg-id="FXMovies.us" tvg-name="FX Movies HD" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/fxm1111.png" group-title="Movies",FX Movies HD\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/10260.m3u8\n\n#EXTINF:-1 tvg-id="FXMovies.us" tvg-name="FX Movies" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/fxm1111.png" group-title="Movies",FX Movies\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21166.m3u8\n\n#EXTINF:-1 tvg-id="greatamericancountry.us" tvg-name="Great American Country" tvg-logo="http://163.172.89.228/~msepg/logos/united-states/great-american-country-us.png" group-title="Movies",Great American Country\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/17640.m3u8\n\n#EXTINF:-1 tvg-id="GreatAmericanLiving.us" tvg-name="Great American Faith & Living" tvg-logo="https://www.gacmedia.com/wp-content/uploads/2026/02/Great-American-Faith-Living-BLACK-copy-1024x300.jpg" group-title="Movies",Great American Faith & Living\n\http://31.43.191.125:8080/live/vip6001770656088/c394e34a0504/155537.m3u8\n\n#EXTINF:-1 tvg-id="GreatAmericanFamily.us" tvg-name="Great American Family" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/gac-family-us.png" group-title="Movies",Great American Family\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/17640.m3u8\n\n#EXTINF:-1 tvg-id="HallmarkChannel.us" tvg-name="Hallmark Channel" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/hallmark-channel-us.png" group-title="Movies",Hallmark Channel\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21096.m3u8\n\n#EXTINF:-1 tvg-id="HallmarkChannel.us" tvg-name="Hallmark Channel" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/hallmark-channel-us.png" group-title="Movies",Hallmark Channel\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/46719.m3u8\n\n#EXTINF:-1 tvg-id="HallmarkFamily.us" tvg-name="Hallmark Family" tvg-logo="https://cdn.movieguide.org/wp-content/uploads/2024/02/Screen-Shot-2024-02-21-at-1.38.54-PM.jpeg" group-title="Movies",Hallmark Family\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/21760.m3u8\n\n#EXTINF:-1 tvg-id="HallmarkMoviesandMore.us" tvg-name="Hallmark Movies & More" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Hallmark_Movie-more.png" group-title="Movies",Hallmark Movies & More\n\https://dbrb49pjoymg4.cloudfront.net/v1/master/3fec3e5cac39a52b2132f9c66c83dae043dc17d4/prod_default_xumo-ams-aws/master.m3u8?ads.xumo_channelId=99991709\n\n#EXTINF:-1 tvg-id="HallmarkMoviesandMore.us" tvg-name="Hallmark Movies & More" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Hallmark_Movie-more.png" group-title="Movies",Hallmark Movies & More\n\https://live-content.xumo.com/2777/content/XM0HWD2RABSHXA/25007634/master.m3u8\n\n#EXTINF:-1 tvg-id="Hi-YAH.us" tvg-logo="https://i.imgur.com/sOYAnTB.png" group-title="Movies",Hi-YAH!\n\https://linear-59.frequency.stream/dist/plex/59/hls/master/playlist.m3u8\n\n#EXTINF:-1 tvg-id="MiramaxMovieChannel.us" tvg-name="Miramax Movies" tvg-logo="https://images.plex.tv/photo?size=large-1920&scale=1&url=https%3A%2F%2Fprovider-static.plex.tv%2Fepg%2Fcms%2Fproduction%2F39d7cc81-90e2-4ffa-a5f3-8cdc69c86db6%2FMIRAMAX_LOGO_VARIATION_2_-_Gabe_Evans.png" group-title="Movies",Miramax Movies\n\https://pb-w5d3w3kisxahy.akamaized.net/playlist.m3u8\n\n#EXTINF:-1 tvg-id="MOVIESPHERE.us" tvg-name="MovieSphere" tvg-logo="https://images-cdn2.welcomesoftware.com/assets/Moviesphere-hero.png/Zz0zZmZmOWIxMmExNGUxMWVmYTUwY2FlYmM1NTY3YTAzZA==?width=880&height=494" group-title="Movies",MovieSphere\n\https://moviesphereuk-samsunguk.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="ParamountNetwork.us" tvg-name="Paramount Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/Paramount_Network.png" group-title="Movies",Paramount Network\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/10464.m3u8\n\n#EXTINF:-1 tvg-id="sony.us" tvg-name="SONY MOVIE CHANNEL" tvg-logo="https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/sony-movies-us.png" group-title="Movies",Sony Movie Channel\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/2214.m3u8\n\n#EXTINF:-1 tvg-id="Mystery Science Theater 3000" tvg-logo="https://i.imgur.com/8KWjY4o.png" group-title="Sci-Fi",Mystery Science Theater 3000\n\https://d1c73nj8qxp55a.cloudfront.net/Mystery_Science_Theater_3000.m3u8\n\n#EXTINF:-1 tvg-id="636c2b3c55d2e700074105c4" tvg-name="PBSAntiquesRoadshow" tvg-ogo="https://www.pngfind.com/pngs/m/72-729429_antiques-roadshow-logo-hd-png-download.png" group-title="Home + Food",Antiques Roadshow PBS\n\https://amg00953-pbsusa-antiroadshow-xumo-x6ud5.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="AntiquesRoadshowUK.us" tvg-name="Antiques Roadshow UK" tvg-logo="https://upload.wikimedia.org/wikipedia/en/thumb/a/a0/Antiques_Roadshow_%28title_card%29.jpg/250px-Antiques_Roadshow_%28title_card%29.jpg" group-title="Home + Food",Antiques Roadshow UK\n\https://bbc-antiquesroadshowuk-1-us.xumo.wurl.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="C647.257.ersatztv.org" tvg-name="Buck Rogers in the 25th Century" tvg-logo="https://i.imgur.com/uoCiRjM.png" group-title="Classic TV",Buck Rogers in the 25th Century\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/251702.m3u8\n\n#EXTINF:-1 tvg-id="66ba495ffe11e5000881f049" tvg-name="Cheers + Frasier"  tvg-logo="https://images.pluto.tv/channels/66ba495ffe11e5000881f049/colorLogoPNG.png" group-title="Classic TV",Cheers + Frasier\n\https://jmp2.uk/plu-66ba495ffe11e5000881f049.m3u8\n\n#EXTINF:-1 tvg-id="C711.249.ersatztv.org" tvg-name="CHIPS" tvg-logo="https://i.imgur.com/GC1Vdpa.png" group-title="Classic TV",CHiPs\n\http://hardcoremedia.xyz/live/3PZKt4FTmA/jdhWBp9vatVP/251707.m3u8\n\n#EXTINF:-1 tvg-id="keepingapearances.uk" tvg-name="Keeping Up Appearances" tvg-logo="https://247hosting.xyz/images/247/Keeping.Up.Appearances.jpg" group-title="Classic TV",Keeping Up Appearances\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/224248.m3u8\n\n#EXTINF:-1 tvg-id="thedukesofhazzard.us" tvg-name="The Dukes of Hazzard" tvg-logo="https://247hosting.xyz/images/247/The.Dukes.of.Hazzard.jpg" group-title="Classic TV",The Dukes of Hazzard\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/224619.m3u8\n\n#EXTINF:-1 tvg-id="Munsters" tvg-name="The Munsters" tvg-logo="https://image.tmdb.org/t/p/original/zC1aY5o2c0ZCyqx43uboJMqbXhS.png" group-title="Classic TV",The Munsters\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/224680.m3u8\n\n#EXTINF:-1 tvg-id="SavedbytheBell.us" tvg-name="Saved By The Bell" tvg-logo="https://banner2.cleanpng.com/20180512/qiq/kisspng-zachary-zack-morris-kelly-kapowski-t-shirt-telev-5af6d20bcc2390.5900093715261250678362.jpg" group-title="Classic TV",Saved By The Bell\n\https://xumo-xumoent-vc-111-0pd1g.fast.nbcuni.com/live/master.m3u8\n\n#EXTINF:-1 tvg-id="LooneyTunes.us" tvg-name="Looney Tunes Cartoons" tvg-logo="https://mediaproxy.tvtropes.org/width/1200/https://static.tvtropes.org/pmwiki/pub/images/looney_tunes_logo_9.png" group-title="Classic TV",Looney Tunes Cartoons\n\http://hardcoremedia.xyz/live/3PZKt4FTmA/jdhWBp9vatVP/252204.m3u8\n\n#EXTINF:-1 tvg-id="TheThreeStooges+.us" tvg-name="The Three Stooges" tvg-logo="http://teemorris.com/wp-content/uploads/2010/12/Stoogelogo.png" group-title="Classic TV",The Three Stooges\n\https://amg02451-c3-amg02451c1-vizio-us-3670.playouts.now.amagi.tv/playlist/amg02451-c3entertainmentinc-thethreestooges-vizious/playlist.m3u8\n\n#EXTINF:-1 tvg-id="ACCNetwork.us" tvg-name="ACC Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/ACC_Network_ESPN.png" group-title="Sports",ACC Network\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/9273.m3u8\n\n#EXTINF:-1 tvg-id="AtlantaBraves.mlb" tvg-name="ATLANTA BRAVES" tvg-logo="https://img.mlbstatic.com/mlb-images/image/upload/t_4x1/t_w1024/v1775155466/mlb/iefkclr3ijprh82tt4t9.png" group-title="Sports",ATLANTA BRAVES\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/324234.m3u8\n\n#EXTINF:-1 tvg-id="ESPN.us" tvg-name="ESPN" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/espn.png" group-title="Sports",ESPN\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/14197.m3u8\n\n#EXTINF:-1 tvg-id="ESPN2.us" tvg-name="ESPN 2" tvg-logo="http://onlytimewilltell.xyz:2086/images/017f41a2ef4ff9d39f45f680b88cd23b.png" group-title="Sports",ESPN 2\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/2210.m3u8\n\n#EXTINF:-1 tvg-id="ESPNEWS.us" tvg-name="ESPN News" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/espnnews.png" group-title="Sports",ESPN News\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20910.m3u8\n\n#EXTINF:-1 tvg-id="ESPNU.us" tvg-name="ESPN U" tvg-logo="https://static.epg.best/us/ESPNU.us.png" group-title="Sports",ESPN U\n\http://85.237.89.160:9590/usa-s/ESPN-U-HD/index.m3u8\n\n#EXTINF:-1 tvg-id="foxSports1.us" tvg-name="Fox Sports 1" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/foxfs1.png" group-title="Sports",US FOX Sports 1\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20917.m3u8\n\#EXTINF:-1 tvg-id="FoxSports2.us" tvg-name="Fox Sports 2" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/foxfs2.png" group-title="Sports",Fox Sports 2\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/328476.m3u8\n\n#EXTINF:-1 tvg-id="MASN.us" tvg-name="Mid Atlantic Sports Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/MASN-Logo.png" group-title="Sports",MASN\n\http://cord-cutter.net:8080/live/aliciabutcher@gmail.com/CmKRbFkf2r/65697.m3u8\n\n#EXTINF:-1 tvg-id="MLBNetwork.us" tvg-name="MLB Network" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/mlb.png" group-title="Sports",MLB Network\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20925.m3u8\n\n#EXTINF:-1 tvg-id="nauticalchannel.us" tvg-name="Nautical Channel" tvg-logo="https://upload.wikimedia.org/wikipedia/fr/b/be/Nautical_Channel.png" group-title="Sports", Nautical Channel\n\https://a-cdn.klowdtv.com/live2/nautical_720p/playlist.m3u8\n\n#EXTINF:-1 tvg-id="NESN.us" tvg-name="NESN HD" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/NESN.png" group-title="Sports",NESN HD\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20938.m3u8\n\n#EXTINF:-1 tvg-id="NESN.us" tvg-name="NESN HD" tvg-logo="https://cantseeus.com/wp-content/uploads/2023/10/NESN.png" group-title="Sports",NESN HD\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/261656.m3u8\n\n#EXTINF:-1 tvg-id="NESNplus.us" tvg-name="NESN +" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/c/c2/Nesnplus.png" group-title="Sports",NESN+\n\http://hardcoremedia.xyz:80/live/3PZKt4FTmA/jdhWBp9vatVP/261656.m3u8\n\n#EXTINF:-1 tvg-id="NFLNetwork.us" tvg-name="NFL NETWORK" tvg-logo="nfl-network-us.png" group-title="Sports",NFL NETWORK\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/83724.m3u8\n\n#EXTINF:-1 tvg-id="TSN1HD.ca" tvg-name="TSN 1" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/canada/tsn-1-ca.png" group-title="Sports",TSN 1\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/57292.m3u8\n\n#EXTINF:-1 tvg-id="TSN2HD.ca" tvg-name="TSN 2" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/canada/tsn-2-ca.png" group-title="Sports",TSN 2\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/47442.m3u8\n\n#EXTINF:-1 tvg-id="TSN3HD.ca" tvg-name="TSN 3" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/canada/tsn-3-ca.png" group-title="Sports",TSN 3\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20979.m3u8\n\n#EXTINF:-1 tvg-id="TSN4HD.ca" tvg-name="TSN 4" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/canada/tsn-4-ca.png" group-title="Sports",TSN 4\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/66783.m3u8\n\n#EXTINF:-1 tvg-id="TSN5HD.ca" tvg-name="TSN 5" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/canada/tsn-5-ca.png" group-title="Sports",TSN 5\n\http://206.212.242.25:80/live/hhXjW5P/34695701563/20981.m3u8\n\n#EXTINF:-1 tvg-id="4K.travel.us" tvg-name="4K Travel" tvg-logo="https://vcz-ktest2-cloud-vodlix-com.b-cdn.net/u/ktest2/files/thumbs/2024/04/08/1712612339bhKq2lZNGi-original-I5f7f5UE.png" group-title="Travel",4K Travel\n\https://streams2.sofast.tv/sofastplayout/33c31ac4-51fa-46ae-afd0-0d1fe5e60a80_0_HLS/master.m3u8\n\n#EXTINF:-1 tvg-id="GoTraveler.us" tvg-name="Go Traveler" tvg-logo="https://i.imgur.com/IaRcN1G.png" group-title="Travel",Go Traveler\n\https://amg09501-amg09501c1-klowdtv-us-2398.playouts.now.amagi.tv/playlist/amg09501-quester-gotraveler-klowdtvus/playlist.m3u8\n\n#EXTINF:-1 tvg-id="INTRAVEL.nl@Philippines" tvg-name="InTravel" tvg-logo="https://cdn.uc.assets.prezly.com/731574b6-2dab-4d87-85cf-fa48648b845a/" group-title="Travel",INTRAVEL\n\https://amg00861-amg00861c10-firetv-us-4726.playouts.now.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="PBSTravel.us@SD" tvg-name="PBS Travel" tvg-logo="https://i.imgur.com/A6GXhta.png" group-title="Travel",PBS Travel\n\https://d3hqevbyoxtkoi.cloudfront.net/PBS_Travel.m3u8\n\n#EXTINF:-1 tvg-id="tvstraveler.us" tvg-name="TVS Traveler" tvg-logo="https://i.imgur.com/IaRcN1G.png" group-title="Travel",TVS Traveler\n\https://rpn.bozztv.com/gusa/gusa-tvstravel/index.m3u8\n\n#EXTINF:-1 tvg-id="TastemadeTravel.us" tvg-name="Tastemade Travel" tvg-logo="https://static.wixstatic.com/media/64d944_4be978579b3c4fad85bed6ed975bb81d~mv2.png/v1/fit/w_360,h_640,q_90,enc_avif,quality_auto/64d944_4be978579b3c4fad85bed6ed975bb81d~mv2.png" group-title="Travel",Tastemade Travel\n\https://tm-tmtar-xumo.amagi.tv/playlist.m3u8\n\n#EXTINF:-1 tvg-id="TastemadeTravel.us" tvg-name="Tastemade Travel" tvg-logo="https://static.wixstatic.com/media/64d944_4be978579b3c4fad85bed6ed975bb81d~mv2.png/v1/fit/w_360,h_640,q_90,enc_avif,quality_auto/64d944_4be978579b3c4fad85bed6ed975bb81d~mv2.png" group-title "Travel",Tastemade Travel\n\https://d6ef3usc6d9cl.cloudfront.net/Tastemade_Travel.m3u8\n\n#EXTINF:-1 tvg-id="400000068" tvg-logo="https://canvas-lb.tubitv.com/opts/c6ExCQMtlVF-oA==/c2a8988f-3fff-4de6-b3b1-e8cabee3b787/CPwDEJ0COgUxLjEuOQ==" group-title="Travel",WB Travel+Adventure\n\https://live-manifest.production-public.tubi.io/live/399519f7-b848-4c8e-aaac-884546a1d916/playlist.m3u8\n\n#EXTINF:-1 tvg-id="BBCOne.uk" tvg-name="UK: BBC One" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/united-kingdom/bbc-one-uk.png" group-title="UK",UK: BBC One\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/53649.m3u8\n\n#EXTINF:-1 tvg-id="BBCTwo.uk" tvg-name="UK: BBC Two" tvg-logo="https://docdog.top/logo/countries/uk/bbc2.png" group-title="UK",UK: BBC Two\n\http://nocable.cc:8080/live/sue@pedero.com/sue@2023/53650.m3u8\n\n#EXTINF:-1 tvg-id="BBCThree.uk" tvg-name="UK: BBC Three" tvg-logo="https://docdog.top/logo/countries/uk/bbc3.png" group-title="UK",UK: BBC Three\n\http://fireplayusa.pro:80/live/David-0924/WyB8RS49355/294534.m3u8\n\n#EXTINF:-1 tvg-id="Channel4.uk" tvg-name="UK: Channel 4" tvg-logo="https://docdog.top/logo/countries/uk/channel4.png" group-title="UK",UK: Channel 4\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/99138.m3u8\n\n#EXTINF:-1 tvg-id="Channel5.uk" tvg-name="UK: Channel 5" tvg-logo="https://docdog.top/logo/countries/uk/channel5.png" group-title="UK",UK: Channel 5\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/53653.m3u8\n\n#EXTINF:-1 tvg-id="UandEden.uk" tvg-name="UK: EDEN" tvg-logo="https://docdog.top/logo/countries/uk/eden.png" group-title="UK",UK: EDEN\n\http://31.43.191.125:8080/restream/restream/1887.m3u8\n\n#EXTINF:-1 tvg-id="ITV1Wales.uk" tvg-name="ITV 1" tvg-logo="http://163.172.89.228/~msepg/logos/united-kingdom/itv-uk.png" group-title="UK",UK: ITV 1\n\http://tvmate.icu:8080/live/drudolf@bellsouth.net/drudolf@2024/53651.m3u8\n\n#EXTINF:-1 tvg-id="ITV2.uk" tvg-name="ITV 2" tvg-logo="http://163.172.89.228/~msepg/logos/united-kingdom/itv-2-uk.png" group-title="UK",UK: ITV2\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53911.m3u8\n\n#EXTINF:-1 tvg-id="ITV3.uk" tvg-name="ITV 2" tvg-logo="http://163.172.89.228/~msepg/logos/united-kingdom/itv-3-uk.png" group-title="UK",UK: ITV3\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53909.m3u8\n\n#EXTINF:-1 tvg-id="ITV4.uk" tvg-name="UK: ITV4" tvg-logo="https://www.pngfind.com/pngs/m/345-3451970_itv-3-logo-png-png-download-itv-4.png" group-title="UK",UK: ITV4\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53913.m3u8\n\n#EXTINF:-1 tvg-id="More4.uk" tvg-name="UK: More 4" tvg-logo="https://github.com/tv-logo/tv-logos/blob/main/countries/united-kingdom/4-more-uk.png" group-title="UK",UK: More 4\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53920.m3u8\n\n#EXTINF:-1 tvg-id="RTEOne.ie" tvg-name="UK: RTE 1" tvg-logo="https://docdog.top/logo/countries/uk/rteone.png" group-title="UK",UK: RTE 1\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53951.m3u8\n\n#EXTINF:-1 tvg-id="RTE2.ie" tvg-name="UK: RTE 2" tvg-logo="https://docdog.top/logo/countries/uk/rtetwo.png" group-title="UK",UK: RTE 2\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53952.m3u8\n\n#EXTINF:-1 tvg-id="SkyOne.uk" tvg-name="UK: SKY 1" tvg-logo="https://docdog.top/logo/countries/uk/skyone.png" group-title="UK",UK: SKY 1\n\http://fireplayusa.pro:80/live/Erik1822/9292023/148491.m3u8\n\#EXTINF:-1 tvg-id="SkyTwo.uk" tvg-name="UK: SKY 2" tvg-logo="https://docdog.top/logo/countries/uk/sky2.png" group-title="UK",UK: SKY 2\n\http://31.43.191.125:8080/live/vip6001770656088/c394e34a0504/1878.m3u8\n\n#EXTINF:-1 tvg-id="SkyCinemaFamily.uk" tvg-name="UK: Sky Family" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/1/1f/Sky_Cinema_Family.png" group-title="UK",UK: Sky Family\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53962.m3u8\n\n#EXTINF:-1 tvg-id="VirginOne.ie" tvg-name="UK: Virgin Media 1" tvg-logo="https://docdog.top/logo/countries/uk/virginmedia1.png" group-title="UK",UK: Virgin Media 1\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53996.m3u8\n\n#EXTINF:-1 tvg-id="virgin2.uk" tvg-name="VirginTwo.ie" tvg-logo="https://docdog.top/logo/countries/uk/virginmedia2.png" group-title="UK",UK: Virgin Media 2\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53998.m3u8\n\n#EXTINF:-1 tvg-id="VirginThree.ie" tvg-name="UK: Virgin Media 3" tvg-logo="https://docdog.top/logo/countries/uk/virginmedia3.png" group-title="UK",UK: Virgin Media 3\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/53997.m3u8\n\n#EXTINF:-1 tvg-id="UandYesterday.uk" tvg-name="UK: Yesterday" tvg-logo="https://docdog.top/logo/countries/uk/yesterday.png" group-title="UK",UK: Yesterday\n\http://fireplayusa.pro:80/live/David-0924/WyB8RSfQKr/54000.m3u8\n\n';
		
		if (xTvgUrl) {
			m3u8 = `#EXTM3U x-tvg-url="${xTvgUrl}"\n\n`;
		}

		for (let i = 0; i < channelList.data.length; i++) {
			const c = channelList.data[i];

			if (!c.categoryIDs) {
				console.log("WARN: channel has no category ids", c.id, c.name);
				continue;
			}

			const category = categoryList.data.find(cat => cat.id === c.categoryIDs[0]);
			const catname = group === 'genre' ?  category.name : region;

			if (excludeGroups && new RegExp(excludeGroups).test(category.name)) continue;
			if (excludeChannels && new RegExp(excludeChannels).test(c.name)) continue;

			const tvgChno = chno !== false ? chno : c.number;
			const id = c.id + (regionalize && region ? '-' + region : '');
			// old v1 -> let url = bootData.servers.stitcher + c.stitched.path + '?' + bootData.stitcherParams;
			let url = `${bootData.servers.stitcher}/v2${c.stitched.path}?${bootData.stitcherParams}&jwt=${bootData.sessionToken}&masterJWTPassthrough=true`;
			if (vlcopts) {
				if (xff) m3u8 += `#EXTVLCOPT:http-referrer=${xff}\n`;
				m3u8 += `#EXTVLCOPT:http-user-agent=${USERAGENT}\n`;
			} else if (pipeopts) {
				if (xff) url += `|x-forwarded-for="${xff}"`;
				url += `|http-user-agent="${USERAGENT}"`;
			}

			m3u8 += `#EXTINF:-1 tvg-id="${id}" tvg-logo="${c.images[0].url}" tvg-chno="${tvgChno}" group-title="${catname}", ${c.name}\n${url}\n\n`;

			if (chno !== false) chno++;
			numChannels++;
		}
		return { m3u8, numChannels };
	}

	const generateXMLTV = async (region, regionalize) => {
		const obj = {
			"_declaration": {
				"_attributes": {
					"version": "1.0",
					"encoding": "UTF-8"
				}
			},
			"_doctype": "tv SYSTEM \"xmltv.dtv\"",
			"tv": {
				"_attributes": {
					"source-info-name": "nobody,xmltv.net,nzxmltv.com"
				},
				"channel": [],
				"programme": []
			}
		};

		for (let i = 0; i < channelList.data.length; i++) {
			const c = channelList.data[i];

			if (!c.categoryIDs) {
				console.log("WARN: channel has no category ids", c.id, c.name);
				continue;
			}

			const category = categoryList.data.find(cat => cat.id === c.categoryIDs[0]);
			const channel = {
				"_attributes": {
					"id": c.id + (regionalize && region ? '-' + region : '')
				},  
				"display-name": {
					"_text": c.name
				},  
				"lcn": {
					"_text": c.number
				},
				"icon": {
					"_attributes": {
						"src": utils.escapeHTML(c.images[0].url)
					}
				}
			};
			obj.tv.channel.push(channel);
		}

		const getTimeStr = (d) => {
			let timeStr = "";
			const year = d.getUTCFullYear();
			const mon = d.getUTCMonth() + 1;
			const day = d.getUTCDate();
			const hour = d.getUTCHours();
			const min = d.getUTCMinutes();
			const sec = d.getUTCSeconds();

			timeStr += year;
			timeStr += mon < 10 ? '0' + mon : mon;
			timeStr += day < 10 ? '0' + day : day;
			timeStr += hour < 10 ? '0' + hour : hour;
			timeStr += min < 10 ? '0' + min : min;
			timeStr += sec < 10 ? '0' + sec : sec;
			return timeStr;
		}

		for (let i = 0; i < timelineList.data.length; i++) {
			const t = timelineList.data[i];
			const tl = t.timelines.sort((a, b) => a.start - b.start);;
			for (let j = 0; j < tl.length; j++) {
				const entry = tl[j];
				const start = new Date(entry.start);
				const stop = new Date(entry.stop);
				const programme = {
					"_attributes": {
						"channel": t.channelId + (regionalize ? '-' + region : ''),
						"start": `${getTimeStr(start)} +0000`,
						"stop": `${getTimeStr(stop)} +0000`
					},
					"title": {
						"_text": entry.title
					},
					"desc": {
						"_text": entry.episode.description
					},
					"icon": {
						"_attributes": {
							"src": utils.escapeHTML(entry.episode.series.tile.path)
						}
					}
				}
				obj.tv.programme.push(programme);
			}
		}

		return converter.json2xml(JSON.stringify(obj), {compact: true, ignoreComment: true, spaces: 4});
	}

	exports = module.exports = {
		boot,
		channels,
		categories,
		timelines,
		generateM3U8,
		generateXMLTV
	}
})();
