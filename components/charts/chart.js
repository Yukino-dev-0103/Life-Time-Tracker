'use strict';
var _ = require('lodash');
var i18n = require('../../utils/i18n');
var $ = require('jquery');
window.$ = window.jQuery = $;
//var Highcharts = require('highcharts-browserify');
//var Highcharts = require('highstock-browserify');
require('highcharts');
var Highcharts = window.Highcharts;
var extend = require('extend');

//在这里添加highchart的全局设置
Highcharts.setOptions({
    credits: {
        enabled: false
    },
    colors: ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#ec4899', '#8b5cf6', '#14b8a6', '#f43f5e', '#84cc16', '#64748b'],
    chart: {
        style: {
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", Inter, Roboto, Arial, sans-serif'
        }
    },
    global: {
        useUTC: false
    },
    plotOptions: {
        series: {
            // animation: false
            lineWidth: 1
        }
    },
    tooltip: {
        dateTimeLabelFormats: {
            millisecond:"%A, %b %e, %H:%M:%S.%L",
            second:"%A, %b %e, %H:%M:%S",
            minute:"%A, %b %e, %H:%M",
            hour:"%A, %b %e, %H:%M",
            //day:"%A, %b %e, %Y",
            day: "%Y-%m-%d",
            week:"Week from %A, %b %e, %Y",
            month:"%B %Y",
            year:"%Y"
        }
    }
});
// Make monochrome colors and set them as default for all pies
/*Highcharts.getOptions().plotOptions.pie.colors = (function () {
    var colors = [],
        base = Highcharts.getOptions().colors[0],
        i;

    for (i = 0; i < 10; i += 1) {
        // Start out with a darkened base color (negative brighten), and end
        // up with a much brighter color
        colors.push(Highcharts.Color(base).brighten((i - 3) / 7).get());
    }
    return colors;
}());*/

exports.timeline = function(options) {
    var data = options.data;
    var highchartsOptions = {
        title: {
            text: options.title
        },
        plotOptions: {
            series: {
                marker: {
                    enabled: true,
                    symbol: 'circle',
                    radius: 2,
                    // if you want to remove hover efect, add the following lines
                    states: {
                        hover: {
                            radius: 3
                        }
                    }
                }
            }
        },
        xAxis: {
            type: 'datetime',
            dateTimeLabelFormats: { // don't display the dummy year
                millisecond: '%H:%M:%S.%L',
                second: '%H:%M:%S',
                minute: '%H:%M',
                hour: '%H:%M',
                day: '%m-%e',
                week: '%e. %b',
                month: '%b \'%y',
                year: '%Y'
            }
        },
        yAxis: [{
            title: '', //不需要标题
            type: 'datetime',
            dateTimeLabelFormats: { // don't display the dummy year
                hour: '%H:%M',
                day: '%H:%M'
            }
        }, {
            title: i18n.t('dashboard.sleepLength'),
            opposite: true,
            min: 0,
            labels: {
                format: '{value} hours',
            }
        }],
        tooltip: {
            //headerFormat: '<b>{series.name}</b><br>',
            //pointFormat: '{point.x:%m-%e}: {point.y:%H:%m}',
            pointFormat: '<span style="color:{series.color}">\u25CF</span> {series.name}: <b>{point.y:%H:%M}</b><br/>',
            crosshairs: true,
            shared: true
        },

        series: data.series
    };
    /*
    if (options.granularity === 'day') {
        highchartsOptions.xAxis.tickInterval = 24 * 3600 * 1000;
    }*/
    return options.$el.highcharts(highchartsOptions);
};


exports.pie = function(options, highchartOptions) {
    var pieOptions = {
        chart: {
            //plotBackgroundColor: null,
            //plotShadow: false
        },
        title: {
            text: options.title
        },
        tooltip: {
            pointFormat: '{series.name}: <b>{point.percentage:.1f}%</b>'
        },
        plotOptions: {
            pie: {
                allowPointSelect: true,
                cursor: 'pointer',
                dataLabels: {
                    enabled: false,
                    //format: '<b>{point.name}</b>: {point.percentage:.1f} %',
                    //style: {
                    //    color: (Highcharts.theme && Highcharts.theme.contrastTextColor) || 'black'
                    //}
                },
                showInLegend: true
            }
        },
        series: [options.data]
    };

    pieOptions = extend(true, {}, pieOptions, highchartOptions);

    return options.$el.highcharts(pieOptions);
};

exports.bar = function (options, highchartOptions) {
    var columnOptions = {
        chart: {
            type: 'bar'
            //plotBackgroundColor: null,
            //plotShadow: false
        },
        title: {
            text: options.title
        },
        series: options.data
    };

    columnOptions = extend(true, columnOptions, highchartOptions);

    return options.$el.highcharts(columnOptions);
};

exports.column = function (options, highchartOptions) {
    var columnOptions = {
        chart: {
            type: 'column'
            //plotBackgroundColor: null,
            //plotShadow: false
        },
        title: {
            text: options.title
        },
        series: options.data
    };

    columnOptions = extend(true, columnOptions, highchartOptions);

    return options.$el.highcharts(columnOptions);
};

exports.line = function (options, highchartOptions) {
    var lineOptions = {
        chart: {
            type: 'line'
            //plotBackgroundColor: null,
            //plotShadow: false
        },
        title: {
            text: options.title
        },
        series: options.data
    };

    lineOptions = extend(true, lineOptions, highchartOptions);

    return options.$el.highcharts(lineOptions);
};


exports.spiderWeb = function (options, highchartOptions) {
    var spiderWebOptions = {
        chart: {
            polar: true,
            type: 'line'
        },
        pane: {
            size: '80%'
        },

        xAxis: {
            tickmarkPlacement: 'on',
            lineWidth: 0
        },

        yAxis: {
            gridLineInterpolation: 'polygon',
            lineWidth: 0,
            min: 0
        },

        legend: {
            align: 'right',
            verticalAlign: 'top',
            y: 70,
            layout: 'vertical'
        },

        series: options.data
    };

    spiderWebOptions = extend(true, spiderWebOptions, highchartOptions);
    return options.$el.highcharts(spiderWebOptions);
};