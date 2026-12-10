## Purpose
A simple app to demonstrate usage of Fetch(). Two Shot with Deepseek 4.1 Flash

## AI Usage
this one was pretty awesome. Generally I don't like to use flash models to start projects-hard stop at codebase that has folders, but a simple task and a little context goes a long way. (the prompts make me look very lazy but i am a beast, what can i say)

## Prompts
1:
we've been tasked to build a single page web app that uses the fetch() API. We've been given a lot of freedom here, so I am thinking something silly should be great. We might need to make a couple functions but not too complex. Mainly I'd like to call up the https://docs.nekos.best/ api, the https://github.com/RocktimSaikia/anime-chan api, and [Catboy](https://catboys.com/api) api. Basically every time the user interacts with the page via click, decide 5 random locations based on their viewport size and call up the three apis randomly to paint images to their screen. 

2:
let's do away with the dead apis, and also please remove the kanye api, as that's kind of off topic

3:
Great! now some field testing results and mitigation strategies: we call the apis at the same time and place frames in concert, but the images don't all load in concert usually text is first and images scan in like old displays. Can we implement a request buffer of maybe 0.7s so that images have a moment to load and the 'spawn' is in concert? 

4:
perfect! one other thing, our fail messages while sad, are not an api call... I found one kind of perfectly niche called No-as-a-service, is there any chance the free tier would be usable with our buffer time (non priority response) and then we'd just keep our current fail message as a fallback in the case we hit the rate limit or get a too-slow response https://github.com/hotheadhacker/no-as-a-service

## In Between
First Pass: 4.1 Flash found two of the three APIs I pulled off the public APIs list weren't actually alive! it then searched the web and found some loosely similar APIs and used them instead. One of which was the Kanye API, maybe because he is considered a silly guy? I am not sure. I thought it was a bit of a reach for a page that I intended to just have anime and cats on. I like the quotes though. 

Second Pass: simple tweaks, 4.1 flash went ahead and informed me that it switched the image loading from lazy to eager so which matches our usecase well. Next it went to check if NaaS was CORS-friendly, get the rate limits on free tier, forced a failiure with vscode's browser to collect data on the actual performance of the new api, and gave me a report. Our fallback (static fail) showed up in testing, so we can assume it'll be a mixture in production not all NaaS, not all static due to our buffer length. The balance we are looking to strike with the buffer is to make everything appear when the user clicks, but also have everything appear at the same time. Downscaling incoming images might be an option worth pursuing, but that might add more delay (?)